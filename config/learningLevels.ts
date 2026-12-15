// 기존 식별자는 저장 자료와 참조를 유지하기 위해 보존한다.
export const levels = ['school', 'academy', 'advanced'] as const
export type MaterialLevel = (typeof levels)[number]
export const levelLabels = { school: '초급', academy: '중급', advanced: '고급' } as const
export const archiveLabel = '기존 선행 자료 · 수준 미확정'
export const scopes = ['이전 학년 보강', '현행', '선행'] as const
export type Scope = (typeof scopes)[number]
export const scopeLabel = (s: Scope) => s === '현행' ? '현행(현재 학년)' : s
export const areas = ['어휘', '문법', '독해', '서술형'] as const
export type StudyArea = (typeof areas)[number]
export const questionLabels = ['기본', '응용', '심화'] as const
export type QuestionLevel = (typeof questionLabels)[number]
export function questionRank(value: unknown): 1 | 2 | 3 | null {
  const i = questionLabels.findIndex(label => label === value)
  return i === -1 ? null : (i + 1) as 1 | 2 | 3
}
export function materialGrade<T extends string>(grades: readonly T[], grade: string, scope: Scope = '현행'): T | undefined {
  const i = grades.indexOf(grade as T)
  return i < 0 ? undefined : grades[i + scopes.indexOf(scope) - 1]
}
export function archiveTitle(title: string) {
  return title.replace(/학교형|일반학원형|상위학원형|선행형/g, name =>
    ({ 학교형: levelLabels.school, 일반학원형: levelLabels.academy, 상위학원형: levelLabels.advanced, 선행형: archiveLabel })[name] ?? name)
}
export type GrowthEntry = {
  id: string
  area: StudyArea
  material_level: MaterialLevel
  scope: Scope
  grade: string
  observation: string
  created_at: string
}
