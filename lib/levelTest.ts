// 레벨테스트 규칙 (화면·API 가 함께 쓴다): 학년 목록, 시험지 목록, 채점, 추천 반 판정.
// 시험지 내용은 data/level-tests/*.json — 새 시험지를 만들면 아래 LEVEL_TESTS 에 한 줄 추가한다. AI API 는 호출하지 않는다.

import type {
  LevelTest,
  LevelTestAnswers,
  LevelTestForm,
  LevelTestItem,
  LevelTestOverrides,
  LevelTestRecommendation,
  LevelTestScore,
  LevelTestSection,
} from '@/types/levelTest'
import { LEVEL_TEST_BANDS, LEVEL_TEST_STRENGTH_MIN, LEVEL_TEST_WEAKNESS_MAX, type LevelTestBand } from '@/config/levelTestBands'
import e3A from '@/data/level-tests/e3-A.json'
import e3B from '@/data/level-tests/e3-B.json'
import e4A from '@/data/level-tests/e4-A.json'
import e4B from '@/data/level-tests/e4-B.json'
import e5A from '@/data/level-tests/e5-A.json'
import e5B from '@/data/level-tests/e5-B.json'
import e6A from '@/data/level-tests/e6-A.json'
import e6B from '@/data/level-tests/e6-B.json'
import m1A from '@/data/level-tests/m1-A.json'
import m1B from '@/data/level-tests/m1-B.json'
import m2A from '@/data/level-tests/m2-A.json'
import m2B from '@/data/level-tests/m2-B.json'
import m3A from '@/data/level-tests/m3-A.json'
import m3B from '@/data/level-tests/m3-B.json'
import h1A from '@/data/level-tests/h1-A.json'
import h1B from '@/data/level-tests/h1-B.json'
import h2A from '@/data/level-tests/h2-A.json'
import h2B from '@/data/level-tests/h2-B.json'
import h3A from '@/data/level-tests/h3-A.json'
import h3B from '@/data/level-tests/h3-B.json'
import previousE6A from '@/data/level-tests/archive/20261206/e6-A.json'
import previousE6B from '@/data/level-tests/archive/20261206/e6-B.json'
import previousH1A from '@/data/level-tests/archive/20261206/h1-A.json'
import previousH1B from '@/data/level-tests/archive/20261206/h1-B.json'
import previousH2A from '@/data/level-tests/archive/20261206/h2-A.json'
import previousH2B from '@/data/level-tests/archive/20261206/h2-B.json'
import previousH3A from '@/data/level-tests/archive/20261206/h3-A.json'
import previousH3B from '@/data/level-tests/archive/20261206/h3-B.json'

// 학년 폴더 (주소에는 slug 를 쓴다: /materials/level-tests/e3)
export const LEVEL_TEST_GRADES = [
  { slug: 'e3', grade: '초3' },
  { slug: 'e4', grade: '초4' },
  { slug: 'e5', grade: '초5' },
  { slug: 'e6', grade: '초6' },
  { slug: 'm1', grade: '중1' },
  { slug: 'm2', grade: '중2' },
  { slug: 'm3', grade: '중3' },
  { slug: 'h1', grade: '고1' },
  { slug: 'h2', grade: '고2' },
  { slug: 'h3', grade: '고3' },
] as const

export const LEVEL_TEST_FORMS: { form: LevelTestForm; label: string; range: string }[] = [
  { form: 'A', label: 'A형', range: '초급~중급' },
  { form: 'B', label: 'B형', range: '중급~고급' },
]

export const SECTION_LABELS: Record<LevelTestSection, string> = {
  vocab: '어휘',
  grammar: '문법',
  reading: '독해',
  writing: '서술형',
}
export const SECTION_ORDER: LevelTestSection[] = ['vocab', 'grammar', 'reading', 'writing']

const LEVEL_TESTS: LevelTest[] = [
  e3A, e3B, e4A, e4B, e5A, e5B, e6A, e6B,
  m1A, m1B, m2A, m2B, m3A, m3B, h1A, h1B, h2A, h2B, h3A, h3B,
] as LevelTest[]

export function gradeBySlug(slug: string) {
  return LEVEL_TEST_GRADES.find((g) => g.slug === slug) ?? null
}
export function slugOfGrade(grade: string): string | null {
  return LEVEL_TEST_GRADES.find((g) => g.grade === grade)?.slug ?? null
}
export function findLevelTest(grade: string, form: string): LevelTest | null {
  return LEVEL_TESTS.find((t) => t.grade === grade && t.form === form) ?? null
}
export function findLevelTestById(id: string): LevelTest | null {
  // 새 응시는 새 ID, 저장된 과거 응시는 당시 ID의 정의로 읽고 채점한다.
  return LEVEL_TESTS.find((t) => t.id === id) ??
    ([previousE6A, previousE6B, previousH1A, previousH1B, previousH2A, previousH2B, previousH3A, previousH3B] as LevelTest[]).find(t => t.id === id) ?? null
}
export function levelTestsOfGrade(grade: string): LevelTest[] {
  return LEVEL_TESTS.filter((t) => t.grade === grade)
}

// 문항을 영역 순서대로 (시험지·답안지·응시 화면 모두 이 순서·번호를 쓴다)
export function orderedItems(test: LevelTest): LevelTestItem[] {
  return SECTION_ORDER.flatMap((s) => test.items.filter((i) => i.section === s))
}

export const CHOICE_MARKS = ['①', '②', '③', '④', '⑤']

// 쓰기 답 비교용: 대소문자·앞뒤 공백·여러 칸 공백·끝 문장부호·곧은/굽은 따옴표 차이는 무시
export function normalizeWritten(s: string): string {
  return s
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.!?]+$/, '')
    .trim()
}

export function isItemCorrect(item: LevelTestItem, answers: LevelTestAnswers, overrides: LevelTestOverrides = {}): boolean {
  return levelTestItemPoints(item, answers, overrides) === item.points
}

export function levelTestItemPoints(item: LevelTestItem, answers: LevelTestAnswers, overrides: LevelTestOverrides = {}): number {
  const override = overrides[item.id]
  if (typeof override === 'boolean') return override ? item.points : 0
  if (typeof override === 'number' && item.type === 'write' && item.rubric && Number.isInteger(override) && override >= 0 && override <= item.points) return override
  const given = answers[item.id]
  if (given === undefined || given === '') return 0
  if (item.type === 'mc') return Number(given) === item.answer ? item.points : 0
  const g = normalizeWritten(String(given))
  return [String(item.answer), ...(item.accept ?? [])].some((a) => normalizeWritten(a) === g) ? item.points : 0
}

export function validLevelTestOverrides(test: LevelTest, value: unknown): value is LevelTestOverrides {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return Object.entries(value).every(([id, v]) => {
    const item = test.items.find(q => q.id === id)
    return !!item && (typeof v === 'boolean' || (item.type === 'write' && !!item.rubric && typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= item.points))
  })
}

export function scoreLevelTest(test: LevelTest, answers: LevelTestAnswers, overrides: LevelTestOverrides = {}): LevelTestScore {
  const correctIds: string[] = []
  const itemScores: Record<string, number> = {}
  const sections = SECTION_ORDER.map((section) => {
    const items = test.items.filter((i) => i.section === section)
    let score = 0
    let correct = 0
    for (const it of items) {
      const earned = levelTestItemPoints(it, answers, overrides)
      itemScores[it.id] = earned
      score += earned
      if (earned === it.points) {
        correct++
        correctIds.push(it.id)
      }
    }
    return { section, score, max: items.reduce((a, i) => a + i.points, 0), correct, count: items.length }
  }).filter((s) => s.count > 0)
  const total = sections.reduce((a, s) => a + s.score, 0)
  const max = sections.reduce((a, s) => a + s.max, 0)
  return { total, max, percent: max ? Math.round((total / max) * 100) : 0, sections, correctIds, itemScores }
}

// 이전 학년 보강은 모든 학년에서 공통 안내한다. 초등 전용 알파벳 안내는 포함하지 않는다.
export function bandAdvice(band: LevelTestBand, _grade: string): string {
  return band.advice
}

export const M1_RECOMMENDATION_NOTE = '중1 추천은 검수용 기준입니다. A형 중급·B형 고급 후보는 독해 12/24점·쓰기 4/16점·문장 영작 합계 2점 이상, B형 선행 후보는 독해 16/24점·쓰기 8/16점·두 영작 각각 2점 이상을 함께 확인합니다. 영역별 수업 수준은 선생님이 결정합니다.'
export function levelTestReviewNote(grade: string): string {
  return ['중1', '중2', '중3'].includes(grade) ? M1_RECOMMENDATION_NOTE.replace('중1', grade) : ''
}

export function recommendLevel(form: LevelTestForm, percent: number, grade: string, score?: LevelTestScore): LevelTestRecommendation {
  const match = LEVEL_TEST_BANDS[form].find((b) => percent >= b.min) ?? LEVEL_TEST_BANDS[form][LEVEL_TEST_BANDS[form].length - 1]
  const band = grade === "고3" && form === "B" && percent >= 80 ? { ...match, band: "고급 · 현행", summary: "고급 자료에서 적용을 확인해 보세요.", advice: "고등 과정 내에서 영역별로 어려운 문제에 도전해 보세요." } : match
  if (grade.startsWith('고') && score?.sections.find(s => s.section === 'reading')?.max === 40) {
    const reading = score?.sections.find(s => s.section === 'reading')
    const writing = score?.sections.find(s => s.section === 'writing')
    const supported = !!reading && !!writing && reading.score >= reading.max * .5 && writing.score >= writing.max * .5
    return { band: supported ? `${band.band} 후보` : '추가 확인 필요',
      summary: supported ? '이번 답안의 총점·독해·쓰기 수행을 함께 본 검수용 후보입니다.' : '총점과 별도로 독해·직접 쓰기의 수행을 더 확인해야 합니다.',
      advice: '내신 준비 문항과 모의고사형 독해를 나누어 확인하고 선생님이 최종 판단합니다. 듣기·전체 모의고사 운영·수능 등급을 확정하는 결과는 아닙니다.' }
  }
  if (levelTestReviewNote(grade) && ((form === 'A' && percent >= 65) || (form === 'B' && percent >= 60))) {
    const reading = score?.sections.find(s => s.section === 'reading')?.score ?? 0
    const writing = score?.sections.find(s => s.section === 'writing')?.score ?? 0
    const compositionIds = grade === '중1' && form === 'A' ? ['w2', 'w4'] : ['w3', 'w4']
    const composition = compositionIds.map(id => score?.itemScores?.[id] ?? 0)
    const basicEvidence = reading >= 12 && writing >= 4 && composition.reduce((a,b) => a+b,0) >= 2
    const prestudyEvidence = reading >= 16 && writing >= 8 && composition.every(p => p >= 2)
    if (!basicEvidence || (form === 'B' && percent >= 80 && !prestudyEvidence)) return {
      band: '추가 확인 필요',
      summary: `총점은 ${band.band} 범위이나 독해·영작 확인 조건을 아직 충족하지 않았습니다.`,
      advice: '답안과 부분점수를 확인하고, 새 문장에서 도움 없이 읽고 쓸 수 있는지 선생님이 최종 확인해주세요.'
    }
    return { band: `${band.band} 후보`, summary: '총점과 독해·쓰기 확인 조건을 충족한 참고 결과입니다. 영역별로 적합한 교재를 확인하세요.', advice: '새 지문과 영작에서 독립 적용을 확인한 뒤 선생님이 영역별 수업 수준을 결정해주세요.' }
  }
  return { band: band.band, summary: band.summary, advice: bandAdvice(band, grade) }
}

export function highSchoolReadiness(test: LevelTest, score: Pick<LevelTestScore, 'sections'>): string {
  if (!test.profile || !test.grade.startsWith('고')) return ''
  const reading = score.sections.find(s => s.section === 'reading')
  const school = score.sections.filter(s => s.section !== 'reading')
  return `내신 학습 준비 문항 ${school.reduce((n,s) => n+s.score,0)}/${school.reduce((n,s) => n+s.max,0)}점 · 모의고사형 독해 ${reading?.score ?? 0}/${reading?.max ?? 0}점. 듣기·전체 시험 시간 운용·수능 등급은 이 결과로 판단하지 않습니다.`
}

// 영역별 강점·약점 (영역 백분율 기준)
export function strengthsAndWeaknesses(score: LevelTestScore): { strengths: LevelTestSection[]; weaknesses: LevelTestSection[] } {
  const pct = (s: { score: number; max: number }) => (s.max ? (s.score / s.max) * 100 : 0)
  return {
    strengths: score.sections.filter((s) => pct(s) >= LEVEL_TEST_STRENGTH_MIN).map((s) => s.section),
    weaknesses: score.sections.filter((s) => pct(s) <= LEVEL_TEST_WEAKNESS_MAX).map((s) => s.section),
  }
}

// 시험지 JSON 검사 (scripts/check-level-test.ts 와 화면 안전장치)
export function levelTestProblems(test: LevelTest): string[] {
  const errors: string[] = []
  const ids = new Set<string>()
  const passageIds = new Set(test.passages.map((p) => p.id))
  for (const it of test.items) {
    if (ids.has(it.id)) errors.push(`문항 id 중복: ${it.id}`)
    ids.add(it.id)
    if (!it.explanation) errors.push(`${it.id}: 해설 없음`)
    if (it.passageId && !passageIds.has(it.passageId)) errors.push(`${it.id}: 지문 ${it.passageId} 없음`)
    if (it.type === 'mc') {
      const choiceCount = test.grade.startsWith('고') && test.id.includes('-v20261206') ? 5 : 4
      if (!Array.isArray(it.choices) || it.choices.length !== choiceCount) errors.push(`${it.id}: 보기가 ${choiceCount}개가 아님`)
      if (typeof it.answer !== 'number' || it.answer < 0 || it.answer >= (it.choices?.length ?? 0)) errors.push(`${it.id}: 정답 번호 이상`)
      if (it.choices && new Set(it.choices).size !== it.choices.length) errors.push(`${it.id}: 같은 보기가 있음`)
    } else if (typeof it.answer !== 'string' || !it.answer.trim()) errors.push(`${it.id}: 쓰기 모범답 없음`)
    if (it.rubric && (it.type !== 'write' || !it.rubric.length || it.rubric.some(r => !r.trim()))) errors.push(`${it.id}: 부분점수 기준 확인 필요`)
  }
  const max = test.items.reduce((a, i) => a + i.points, 0)
  if (max !== 100) errors.push(`총점이 100점이 아니라 ${max}점`)
  return errors
}

/** 학부모와 공유하는 수업 출발점. 기존 시험지별 배점과 독해·쓰기 조건을 그대로 따른다. */
export function placementGuide(form: LevelTestForm, grade: string, score: LevelTestScore) {
  const rec = recommendLevel(form, score.percent, grade, score)
  const level = rec.band.startsWith('추가') ? '추가 확인 필요' : rec.band.split(' · ')[0]
  const threshold = form === 'A'
    ? 'A형은 65점 미만 초급, 65점 이상 중급입니다. 40점 미만은 이전 학년 보강도 검토합니다.'
    : 'B형은 35점 미만 초급, 35점부터 중급, 60점부터 고급입니다.'
  const gate = grade.startsWith('고') && score.sections.some(s=>s.section==='reading' && s.max===40)
    ? ' 독해와 쓰기에서 각각 절반 이상을 받아야 합니다.'
    : grade.startsWith('중') && (form==='A' ? score.percent>=65 : score.percent>=60)
      ? form==='B' && score.percent>=80 ? ' 독해 16점·쓰기 8점 이상, 두 영작 각각 2점 이상도 확인합니다.' : ' 독해 12점·쓰기 4점 이상, 문장 영작 합계 2점 이상도 확인합니다.'
      : ''
  const evidence = level==='추가 확인 필요' ? '점수 기준과 함께 확인하는 독해 또는 쓰기 조건이 부족해, 새 문장으로 다시 확인하겠습니다.'
    : form==='A' && score.percent>=85 ? '현재 학년의 중급 자료로 시작하고 B형으로 고급 가능성을 확인하겠습니다.'
    : form==='B' && score.percent>=80 && grade!=='고3' ? '현재 학년의 고급 자료로 시작하고, 다음 학년 내용을 미리 다룰 수 있는지 영역별로 확인하겠습니다.'
    : form==='B' && score.percent<35 ? 'A형으로 초급과 중급 중 어느 수준의 자료가 적합한지 확인하겠습니다.'
    : form==='A' && score.percent<40 ? '이전 학년의 학습에서 보강이 필요한 부분을 먼저 확인하겠습니다.'
    : '현재 학년의 '+level+' 자료로 시작해 영역별 수행에 따라 조절하겠습니다.'
  return { level, criteria: threshold+gate, evidence }
}
