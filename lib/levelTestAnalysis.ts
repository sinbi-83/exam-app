import { placementGuide, scoreLevelTest, highSchoolReadiness, levelTestItemPoints, orderedItems, SECTION_LABELS } from '@/lib/levelTest'
import type { LevelTest, LevelTestItem, LevelTestResultRow, LevelTestSection } from '@/types/levelTest'
import type { LevelTestAnalysis, LevelTestAnalysisEvidence, LevelTestAnalysisItem } from '@/types/levelTestReport'
import { learningTarget } from '@/lib/levelTestLearningTargets'
import { buildSectionDetails } from '@/lib/levelTestSectionDetails'
import { teacherGuidance } from '@/lib/levelTestTeacherGuidance'

// 문항이 실제로 요구하는 작업을 표시한다. 오답만으로 성향·집중력·원인을 추정하지 않는다.
const M3_A: Record<string, [string, string]> = {
  v1: ['기본 어휘 뜻', 'vocab-meaning'], v2: ['숙어 뜻', 'vocab-expression'],
  v3: ['문맥 속 감정 어휘', 'vocab-context'], v4: ['정의에 맞는 어휘', 'vocab-definition'],
  v5: ['숙어 뜻', 'vocab-expression'], v6: ['해로운·해롭지 않은 구별', 'vocab-context'],
  v7: ['문맥 어휘', 'vocab-context'], v8: ['동사·명사 어형', 'vocab-form'],
  g1: ['수동태·불규칙 과거분사', 'grammar-passive'], g2: ['사물 선행사·관계대명사', 'grammar-relative'],
  g3: ['so ~ that 구조', 'grammar-result'], g4: ['현재분사의 명사 수식', 'grammar-participle'],
  g5: ['if 명사절', 'grammar-clause'], g6: ['interested / interesting', 'grammar-participle'],
  g7: ['too ~ to 구조', 'grammar-infinitive'],
  r1: ['글의 주제', 'reading-main'], r2: ['직접 근거·세부 정보', 'reading-detail'],
  r3: ['직접 근거·이유', 'reading-detail'], r4: ['조언을 새 행동에 적용', 'reading-application'],
  r5: ['대화의 이유', 'reading-detail'], r6: ['대화의 조언', 'reading-detail'],
  w1: ['어휘 철자', 'writing-word'], w2: ['수동태·규칙 과거분사 쓰기', 'writing-form'],
  w3: ['관계대명사 문장 결합', 'writing-sentence'], w4: ['so ~ that 조건 영작', 'writing-sentence'],
}

const GROUP_LABELS: Record<string, string> = {
  'vocab-meaning': '어휘 뜻', 'vocab-expression': '숙어', 'vocab-context': '문맥 어휘',
  'vocab-definition': '어휘 정의', 'vocab-form': '어형·품사', 'grammar-general': '기본 어법 적용',
  'grammar-passive': '수동태', 'grammar-relative': '관계사', 'grammar-result': '결과 표현',
  'grammar-participle': '분사', 'grammar-clause': '명사절', 'grammar-infinitive': 'to부정사',
  'reading-main': '주제·요지·목적', 'reading-detail': '직접 근거·내용 확인',
  'reading-application': '추론·적용', 'reading-context': '문맥·글의 흐름',
  'writing-word': '어휘 쓰기', 'writing-form': '동사·어법 형태 쓰기',
  'writing-sentence': '문장 구성·조건 영작',
}

function targetOf(test: LevelTest, item: LevelTestItem): [string, string] {
  if (test.id === 'm3-A' && test.revision === '2026-12-04' && M3_A[item.id]) return M3_A[item.id]
  const p = item.prompt
  if (item.section === 'writing') {
    if (/알파벳/.test(p)) return ['알파벳·철자 완성', 'writing-word']
    if (/단어/.test(p) && !/문장|괄호 안/.test(p)) return ['단어 쓰기·빈칸 완성', 'writing-word']
    if (/형태로|과거분사|빈칸에.*(관계대명사|알맞은)|괄호 안/.test(p) && !/문장.*쓰|한 문장/.test(p)) return ['동사·어법 형태 쓰기', 'writing-form']
    return [p.includes('연결') ? '문장 결합' : p.includes('바꿔') || p.includes('전환') ? '문장 전환' : p.includes('배열') ? '주어진 표현으로 문장 구성' : '조건에 맞는 문장 쓰기', 'writing-sentence']
  }
  if (item.section === 'vocab') {
    if (/반대/.test(p)) return ['반대 뜻 구별', 'vocab-meaning']
    if (/설명|정의/.test(p)) return ['정의에 맞는 어휘', 'vocab-definition']
    if (/관계|품사|형용사|명사.*짝/.test(p)) return ['어형·품사 구별', 'vocab-form']
    if (/표현|숙어/.test(p)) return ['표현·숙어 뜻', 'vocab-expression']
    if (/빈칸|문장|문맥/.test(p)) return ['문맥 속 어휘 선택', 'vocab-context']
    return ['어휘 뜻 구별', 'vocab-meaning']
  }
  if (item.section === 'reading') {
    if (/요지|주제|제목|목적|주장/.test(p)) return ['글의 핵심 파악', 'reading-main']
    if (/실천|적용|추론|함축/.test(p)) return ['글의 내용 추론·적용', 'reading-application']
    if (/순서|삽입|흐름|빈칸/.test(p)) return ['문맥·글의 흐름', 'reading-context']
    return ['지문·대화 내용 확인', 'reading-detail']
  }
  if (/바른 문장|틀린 문장|어법상/.test(p)) return ['종합 어법 판단', 'grammar-general']
  const e = item.explanation
  if (/관계대명사|관계부사/.test(e)) return ['관계사 적용', 'grammar-relative']
  if (/수동태/.test(e)) return ['수동태 적용', 'grammar-passive']
  if (/to부정사|to 부정사|too.*to/.test(e)) return ['to부정사 적용', 'grammar-infinitive']
  if (/분사/.test(e)) return ['분사·동사 형태 구별', 'grammar-participle']
  // 문항별로 확인되지 않은 세부 문법은 넓은 이름으로 보수적으로 표시한다.
  return ['문장 속 어법 적용', 'grammar-general']
}

const planFor: Record<LevelTestSection, string> = {
  vocab: '어휘: 틀린 단어·표현을 뜻과 짧은 예문으로 연결하고, 새 문장에서 다시 확인합니다.',
  grammar: '문법·구문: 틀린 문장의 주어·동사와 핵심 구조를 표시한 뒤, 같은 문법을 새 문장에 적용합니다.',
  reading: '독해: 지문에서 근거와 핵심 문장을 표시하고, 요지 정리와 적용 문제로 연결합니다.',
  writing: '쓰기: 단어·형태 쓰기와 문장 영작을 구분해 보충하고, 도움 후 독립 쓰기로 적용 여부를 확인합니다.',
}

export function buildLevelTestAnalysis(test: LevelTest, row: Pick<LevelTestResultRow, 'student_name' | 'taken_at' | 'answers' | 'overrides'>): LevelTestAnalysis {
  const items: LevelTestAnalysisItem[] = orderedItems(test).map((item, i) => {
    const score = levelTestItemPoints(item, row.answers, row.overrides ?? {})
    const given = row.answers[item.id]
    const empty = given === undefined || String(given).trim() === ''
    const [target, group] = targetOf(test, item)
    const learning = learningTarget(test, item)
    return { id: item.id, number: i + 1, section: item.section, target: learning.label || target, group, score, max: item.points,
      learningPoint: learning.point, practice: learning.practice, concept: learning.concept,
      status: score === item.points ? 'correct' : score > 0 ? 'partial' : empty ? 'unanswered' : 'incorrect',
      manual: typeof row.overrides?.[item.id] === 'boolean' || typeof row.overrides?.[item.id] === 'number' }
  })
  const sections = (['vocab', 'grammar', 'reading', 'writing'] as const).map(section => {
    const a = items.filter(q => q.section === section), score = a.reduce((s, q) => s + q.score, 0), max = a.reduce((s, q) => s + q.max, 0)
    return { section, score, max, percent: max ? Math.round(score / max * 100) : 0, count: a.length,
      correct: a.filter(q => q.status === 'correct').length, partial: a.filter(q => q.status === 'partial').length,
      unanswered: a.filter(q => q.status === 'unanswered').length }
  })
  const groups = [...new Set(items.map(q => q.group))].map(group => ({ group, items: items.filter(q => q.group === group) }))
  const strengths: LevelTestAnalysisEvidence[] = groups.filter(g => g.items.length >= 2 && g.items.every(q => q.status === 'correct'))
    .sort((a, b) => b.items.length - a.items.length).slice(0, 2)
    .map(g => ({ text: `${GROUP_LABELS[g.group] ?? '해당 유형'} ${g.items.length}문항을 모두 정확히 해결했습니다.`, numbers: g.items.map(q => q.number) }))
  if (!strengths.length) {
    const best = sections.filter(s => s.correct > 0).sort((a, b) => b.percent - a.percent)[0]
    if (best) strengths.push({ text: `${SECTION_LABELS[best.section]} ${best.count}문항 중 ${best.correct}문항을 완전히 맞혔습니다.`, numbers: items.filter(q => q.section === best.section && q.status === 'correct').map(q => q.number) })
    else strengths.push({ text: '현재 입력된 답안에서 정답으로 확인된 문항이 없습니다. 쉬운 문장과 표현부터 함께 확인하겠습니다.', numbers: [] })
  }
  const unanswered = items.filter(q => q.status === 'unanswered')
  const areaRate = (g: typeof groups[number]) => sections.find(s => s.section === g.items[0].section)?.percent ?? 100
  const lostPoints = (g: typeof groups[number]) => g.items.filter(q => q.status !== 'unanswered').reduce((sum, q) => sum + q.max - q.score, 0)
  const priorities: LevelTestAnalysisEvidence[] = groups.filter(g => g.items.some(q => q.status === 'incorrect' || q.status === 'partial'))
    .sort((a, b) => areaRate(a) - areaRate(b) || lostPoints(b) - lostPoints(a)).slice(0, 2)
    .map(g => {
      const misses = g.items.filter(q => q.status === 'incorrect' || q.status === 'partial')
      const wrong = misses.filter(q => q.status === 'incorrect').length, partial = misses.filter(q => q.status === 'partial').length
      const counts = [wrong ? `오답 ${wrong}문항` : '', partial ? `부분점수 ${partial}문항` : ''].filter(Boolean).join('·')
      return { text: `${[...new Set(misses.map(q => q.target))].join(', ')}에서 ${counts}이 있어 보충 연습을 권합니다.`, numbers: misses.map(q => q.number) }
    })
  if (unanswered.length) priorities.push({ text: `${unanswered.length}문항은 답안이 입력되지 않아 재확인이 필요합니다.`, numbers: unanswered.map(q => q.number) })
  if (!priorities.length) priorities.push({ text: '이번 시험에서 모든 문항을 정확히 해결했습니다. 다른 지문과 문장에서도 스스로 적용하는지 이어서 확인하겠습니다.', numbers: [] })
  const order = [...sections].filter(s => s.score < s.max).sort((a, b) => a.percent - b.percent).slice(0, 2)
  const sectionDetails = buildSectionDetails(test, row, items, sections)
  const suggestedPlan = order.length ? order.map(s => `${SECTION_LABELS[s.section]}: ${sectionDetails.find(d => d.section === s.section)?.nextSteps.join(' ') || planFor[s.section]}`).join('\n') + '\n재확인: 초기 지도 후 새로운 지문·짧은 영작에서 적용 여부를 확인합니다.'
    : '새 지문과 문장에서도 스스로 적용하는지 확인하고, 수업 목표에 맞춰 다음 과정의 범위를 정합니다.'
  const total = sections.reduce((s, q) => s + q.score, 0), max = sections.reduce((s, q) => s + q.max, 0)
  const summary = total === max ? '이번 시험의 모든 문항을 정확히 해결했습니다. 다음 자료에서 독립 적용을 확인하며 수업 범위를 정하겠습니다.'
    : total === 0 ? '현재 입력된 결과를 바탕으로 쉬운 표현과 기본 문장부터 학습 출발점을 확인하겠습니다.'
      : `${strengths[0].text} ${order.length ? order.map(s => SECTION_LABELS[s.section]).join('·') + '의 미완성 항목을 우선 확인하며 학습을 이어가겠습니다.' : ''}`
  return { analysisVersion: 1, studentName: row.student_name, testId: test.id, testTitle: test.title,
    testRevision: test.revision ?? null, grade: test.grade, form: test.form, takenAt: row.taken_at,
    placement: placementGuide(test.form, test.grade, scoreLevelTest(test, row.answers, row.overrides ?? {})),
    total, max, items, sections, summary: [highSchoolReadiness(test, { sections }), summary].filter(Boolean).join(' '), strengths, priorities, suggestedPlan: teacherGuidance(suggestedPlan), detailVersion: 2, sectionDetails }
}
