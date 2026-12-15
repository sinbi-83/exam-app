// STEP 5: 수준별 지문에 붙일 문제(questions)·서술형(essays)·태그(tags) 콘텐츠를
// 저장 전에 검사한다. AI를 호출하지 않는다. DB에도 접속하지 않는다 (읽기 전용 검사).
//
// 실행: node scripts/check-passage-questions.ts data/passage-sets/파일이름.content.json data/passage-sets/파일이름.json
//       [--allow-legacy]  qid(문항 영구 ID)가 없는 예전 content 파일을 검사할 때만 사용 (없으면 경고로만 표시)
//       [--allow-no-wordbook]  단어장(wordbook)이 없는 예전 content 파일을 검사할 때만 사용
//
// 새로 만든 content 는 모든 문제·서술형에 qid 가 있어야 한다 → 없으면 npm run assign-qids -- <content.json>

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { inspectQids, qidErrors } from '../lib/passageQid.ts'
import { wordbookCoverageProblems } from '../lib/wordbook.ts'

import { passageKeys, setLabels as LABELS, verifyItemLevels } from '../lib/passageLevels.ts'

function stripMarkup(text: string): string {
  return text.replace(/\{\{(v|g|t):([^|}]+)(?:\|[^}]+)?\}\}/g, '$2')
}

function normalize(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9가-힣]+/g, ' ').trim()
}

function wordOverlap(a: string, b: string): number {
  const wa = new Set(normalize(a).split(' ').filter((w) => w.length > 2))
  const wb = new Set(normalize(b).split(' ').filter((w) => w.length > 2))
  if (wa.size === 0 || wb.size === 0) return 0
  let inter = 0
  for (const w of wa) if (wb.has(w)) inter++
  return inter / Math.min(wa.size, wb.size)
}

const contentFile = process.argv[2]
const setFile = process.argv[3]
const allowLegacy = process.argv.includes('--allow-legacy')
const allowNoWordbook = process.argv.includes('--allow-no-wordbook')
if (!contentFile || !setFile) {
  console.error('사용법: node scripts/check-passage-questions.ts <content.json> <원본 지문 세트.json>')
  process.exit(1)
}
const content = JSON.parse(readFileSync(resolve(process.cwd(), contentFile), 'utf-8'))
const set = JSON.parse(readFileSync(resolve(process.cwd(), setFile), 'utf-8'))
const ORDER = passageKeys(content)
if (ORDER.join() !== passageKeys(set.variants).join()) throw Error('본문과 문항의 수준 구성이 다릅니다.')

const errors: string[] = []
const warnings: string[] = []
const summaryRows: any[] = []

for (const v of ORDER) {
  verifyItemLevels(content[v], ORDER.length === 4)
  const c = content[v]
  const label = LABELS[v]
  if (!c) {
    errors.push(`${label}: content 없음`)
    continue
  }
  const body = set.variants[v] as string

  // 1) tagged_body를 벗기면 실제 body와 같아야 한다 (마크업이 원문을 훼손하지 않았는지)
  const stripped = stripMarkup(c.tagged_body)
  if (stripped !== body) {
    errors.push(`${label}: tagged_body에서 마크업을 제거한 결과가 실제 본문과 다릅니다 (마크업이 단어를 바꿨을 가능성).`)
  }

  // 2) 문제 정확히 20개, 유형 배분 mc11/blank5/tf3/match1
  //    순서배열(order)은 더 이상 만들지 않는다 (향미님 요청 2026-11-12: 문제 질이 낮음).
  //    19번 자리도 객관식(mc) — 어법·어휘·내용일치·주제 등 답을 고르는 문제로 만든다.
  const qs = c.questions ?? []
  const counts: Record<string, number> = {}
  for (const q of qs) counts[q.type] = (counts[q.type] ?? 0) + 1
  if (qs.length !== 20) errors.push(`${label}: 문제가 20개가 아니라 ${qs.length}개입니다.`)
  //    단, blank·tf 는 객관식(mc)으로 대체할 수 있다 (예: mc19/match1 — 본문 그대로 빈칸·T/F 대신)
  const replacedByMc = (counts.blank ?? 0) === 0 && (counts.tf ?? 0) === 0
  const expect = replacedByMc ? { mc: 19, match: 1 } : { mc: 11, blank: 5, tf: 3, match: 1 }
  for (const [t, n] of Object.entries(expect)) {
    if ((counts[t] ?? 0) !== n) errors.push(`${label}: ${t} 유형이 ${n}개가 아니라 ${counts[t] ?? 0}개입니다.`)
  }
  if (counts.order) {
    errors.push(`${label}: 순서배열(order) 문제가 ${counts.order}개 있습니다. 순서배열은 쓰지 않고 객관식(어법·어휘·내용 등)으로 바꿔 주세요.`)
  }
  if (qs[18] && qs[18].type !== 'mc') {
    errors.push(`${label}: 19번이 ${qs[18].type} 유형입니다. 19번은 객관식(mc, 어법·어휘·내용 등 답 고르기)이어야 합니다.`)
  }

  // 3) 서술형 정확히 5개
  const es = c.essays ?? []
  if (es.length !== 5) errors.push(`${label}: 서술형이 5개가 아니라 ${es.length}개입니다.`)

  // 4) mc: 보기 5개 + 정답이 보기 안에 있는지 + 해설 존재
  for (const q of qs) {
    if (q.type === 'mc') {
      if (!Array.isArray(q.choices) || q.choices.length !== 5) errors.push(`${label}: mc 문제 보기 개수 이상 - "${q.q}"`)
      if (!q.choices?.includes(q.answer)) errors.push(`${label}: mc 정답이 보기에 없음 - "${q.q}"`)
      if (!q.explanation) errors.push(`${label}: mc 해설 없음 - "${q.q}"`)
    }
    if (q.type === 'blank' || q.type === 'tf') {
      if (q.answer === undefined || q.answer === '') errors.push(`${label}: ${q.type} 정답 없음 - "${q.q}"`)
      if (!q.explanation) errors.push(`${label}: ${q.type} 해설 없음 - "${q.q}"`)
    }
    if (q.type === 'order') {
      if (!q.answer?.length || q.answer.length !== q.items?.length) errors.push(`${label}: order 정답/보기 개수 불일치`)
    }
    if (q.type === 'match') {
      if (!q.pairs?.length) errors.push(`${label}: match 짝 목록 없음`)
    }
  }

  // 5) 서술형: 예시 답안 존재
  for (const e of es) {
    if (!e.sampleAnswer) errors.push(`${label}: 서술형 예시 답안 없음 - "${e.q}"`)
    if (!e.rubric) errors.push(`${label}: 서술형 채점 기준 없음 - "${e.q}"`)
  }

  // 6) 근거 확인: blank 정답 단어, mc/tf 핵심 문구가 본문에 실제로 있는지 (대소문자 무시)
  const bodyLower = body.toLowerCase()
  for (const q of qs) {
    if (q.type === 'blank') {
      if (!bodyLower.includes(String(q.answer).toLowerCase())) {
        errors.push(`${label}: blank 정답 "${q.answer}"이(가) 본문에 없습니다 - "${q.q}"`)
      }
    }
  }

  // 7) 문제 중복(유사) 검사: 같은 유형 안에서 질문 문장 유사도가 너무 높으면 경고
  const mcQs = qs.filter((q: any) => q.type === 'mc')
  for (let i = 0; i < mcQs.length; i++) {
    for (let j = i + 1; j < mcQs.length; j++) {
      const sim = wordOverlap(mcQs[i].q, mcQs[j].q)
      if (sim >= 0.75) warnings.push(`${label}: mc 문제 ${i + 1}번과 ${j + 1}번이 비슷할 수 있습니다 (겹침 ${(sim * 100).toFixed(0)}%) - "${mcQs[i].q}" / "${mcQs[j].q}"`)
    }
  }

  // 8) mc 정답 위치 분포 (완전히 한쪽으로 몰리면 경고)
  const posCounts = [0, 0, 0, 0, 0]
  for (const q of mcQs) {
    const idx = q.choices.indexOf(q.answer)
    if (idx >= 0) posCounts[idx]++
  }
  const maxPos = Math.max(...posCounts)
  if (maxPos >= 7) warnings.push(`${label}: mc 정답 위치가 한 자리에 ${maxPos}개나 몰려 있습니다: [${posCounts.join(', ')}]`)

  // 8-1) 문항 영구 ID(qid): 같은 지문 안 중복/형식 오류는 항상 오류, qid 없음은 --allow-legacy 일 때만 경고
  const qidReport = inspectQids(qs, es)
  qidErrors(qidReport, !allowLegacy).forEach((m) => errors.push(`${label}: ${m}`))
  if (allowLegacy && qidReport.questionsMissing + qidReport.essaysMissing > 0) {
    warnings.push(`${label}: qid 없는 문항 ${qidReport.questionsMissing + qidReport.essaysMissing}개 (legacy 허용 모드)`)
  }

  // 9) 태그 존재 확인
  const tagCounts = {
    vocab: c.tags?.vocab?.length ?? 0,
    grammar: c.tags?.grammar?.length ?? 0,
    topic: c.tags?.topic?.length ?? 0,
  }
  if (tagCounts.vocab === 0) errors.push(`${label}: 어휘 태그가 비어 있습니다.`)
  if (tagCounts.grammar === 0) errors.push(`${label}: 어법 태그가 비어 있습니다.`)
  if (tagCounts.topic === 0) errors.push(`${label}: 주제 태그가 비어 있습니다.`)
  const markupCount = (c.tagged_body.match(/\{\{(v|g|t):/g) ?? []).length
  if (markupCount === 0) errors.push(`${label}: tagged_body에 색깔 마크업이 하나도 없습니다.`)

  // 9-1) 지문 단어장(wordbook): 🔵 단어 전부의 뜻·품사·예문 (data/wordbooks/README.md 의 words 형식)
  //      예전 content 를 검사할 때만 --allow-no-wordbook (없으면 경고로만)
  if (!Array.isArray(c.wordbook) || c.wordbook.length === 0) {
    const msg = `${label}: 단어장(wordbook)이 없습니다. 🔵 단어마다 { word, surface, pos, meaning, sentence } 를 넣어 주세요.`
    if (allowNoWordbook) warnings.push(msg)
    else errors.push(msg)
  } else {
    const wb = wordbookCoverageProblems(c.tagged_body, c.wordbook)
    wb.errors.forEach((m) => errors.push(`${label}: 단어장 ${m}`))
    wb.warnings.forEach((m) => warnings.push(`${label}: 단어장 ${m}`))
  }

  summaryRows.push({
    난이도: label,
    문제: qs.length,
    서술형: es.length,
    '유형(mc/blank/tf/match)': `${counts.mc ?? 0}/${counts.blank ?? 0}/${counts.tf ?? 0}/${counts.match ?? 0}`,
    '태그(어휘/어법/주제)': `${tagCounts.vocab}/${tagCounts.grammar}/${tagCounts.topic}`,
    '마크업 개수': markupCount,
    '한글답변 서술형': es.filter((e: any) => e.answerLang === 'ko').length,
    'qid(문제/서술형)': `${qidReport.questionsWithQid}/${qidReport.essaysWithQid}`,
    단어장: Array.isArray(c.wordbook) ? c.wordbook.length : 0,
  })
}

// 10) 난이도 상승: mc 질문 평균 길이(단어수)가 단계마다 줄어들지 않아야 한다 (거친 지표)
const avgQLen = ORDER.map((v) => {
  const qs = (content[v]?.questions ?? []).filter((q: any) => q.type === 'mc')
  const words = qs.reduce((sum: number, q: any) => sum + normalize(q.q).split(' ').length, 0)
  return qs.length ? +(words / qs.length).toFixed(1) : 0
})
for (let i = 1; i < Math.min(3, avgQLen.length); i++) {
  if (avgQLen[i] < avgQLen[i - 1] - 1) {
    warnings.push(`문제 문장 평균 길이가 ${LABELS[ORDER[i - 1]]}(${avgQLen[i - 1]}) → ${LABELS[ORDER[i]]}(${avgQLen[i]})에서 줄었습니다.`)
  }
}

console.log('=== 단계별 요약 ===')
console.table(summaryRows)
console.log('\n=== mc 문제 문장 평균 길이(단어수, 단계가 올라갈수록 커지는 경향이면 정상) ===')
console.log(ORDER.map((v, i) => `${LABELS[v]}: ${avgQLen[i]}`).join('  |  '))

console.log('\n=== 경고 (자동 판단이 어려운 항목 — 사람이 확인) ===')
if (warnings.length) warnings.forEach((w) => console.log('⚠️ ', w))
else console.log('없음')

console.log('\n=== 검사 결과 ===')
if (errors.length) {
  errors.forEach((e) => console.log('❌', e))
  process.exit(1)
}
console.log('✅ 수준별 모두 20문제+5서술형 / 정답·해설·예시답안 존재 / 근거 단어 확인 / 태그 존재 / qid 중복 없음 / 단어장 확인')
