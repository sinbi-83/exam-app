import { createHash } from 'node:crypto'
import { buildLevelTestAnalysis } from '@/lib/levelTestAnalysis'
import type { LevelTest, LevelTestResultRow } from '@/types/levelTest'
import type { LevelTestReportDraft, LevelTestReportSnapshot, LevelTestReportStore, LevelTestReportView } from '@/types/levelTestReport'

function canonical(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null'
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  const object = value as Record<string, unknown>
  return `{${Object.keys(object).sort().map(key => `${JSON.stringify(key)}:${canonical(object[key])}`).join(',')}}`
}

export function levelTestReportSourceKey(test: LevelTest, row: LevelTestResultRow): string {
  // 점수와 원본 답안·시험지 정의를 모두 포함. 내부 메모와 단순 저장 시간은 포함하지 않는다.
  return createHash('sha256').update(canonical({ test, answers: row.answers, overrides: row.overrides,
    analysis: buildLevelTestAnalysis(test, row) })).digest('hex')
}

export function readLevelTestReportStore(value: unknown): LevelTestReportStore | null {
  if (value === null || value === undefined) return null
  if (!value || typeof value !== 'object') throw new Error('저장된 보고서 형식을 확인해야 합니다.')
  const store = value as LevelTestReportStore
  if (store.schemaVersion !== 1 || !store.draft || !Array.isArray(store.versions) ||
    !['publicNote', 'internalMemo', 'planText', 'sourceKey', 'savedAt'].every(key => typeof (store.draft as unknown as Record<string, unknown>)[key] === 'string')) {
    throw new Error('저장된 보고서 형식을 확인해야 합니다.')
  }
  if (store.versions.some((v, i) => !v || v.version !== i + 1 || typeof v.confirmedAt !== 'string' ||
    typeof v.sourceKey !== 'string' || typeof v.publicNote !== 'string' || typeof v.planText !== 'string' ||
    !v.analysis || v.analysis.analysisVersion !== 1 || !Array.isArray(v.analysis.items) || !Array.isArray(v.analysis.sections))) {
    throw new Error('기존 확정 이력을 확인해야 합니다.')
  }
  return store
}

export function levelTestReportView(test: LevelTest, row: LevelTestResultRow): LevelTestReportView {
  const analysis = buildLevelTestAnalysis(test, row), sourceKey = levelTestReportSourceKey(test, row)
  const store = readLevelTestReportStore(row.analysis_report)
  const draft: LevelTestReportDraft = store ? { ...store.draft, internalMemo: row.memo ?? '' } : {
    publicNote: '', internalMemo: row.memo ?? '', planText: analysis.suggestedPlan, sourceKey, savedAt: '' }
  const latest = store?.versions.at(-1)
  const identical = latest && latest.sourceKey === sourceKey && latest.publicNote === draft.publicNote && latest.planText === draft.planText
  const status = latest ? identical ? 'confirmed' : 'stale' : store ? 'review' : 'draft'
  const correctIds = analysis.items.filter(q => q.status === 'correct').map(q => q.id).sort()
  const needsRegrade = row.score.total !== analysis.total || row.score.max !== analysis.max ||
    canonical([...(row.score.correctIds ?? [])].sort()) !== canonical(correctIds) ||
    !!row.score.itemScores && analysis.items.some(q => row.score.itemScores?.[q.id] !== q.score)
  const warnings: string[] = []
  if (needsRegrade) warnings.push(`기존 저장 점수(${row.score.total}점)와 현재 시험지 기준 분석(${analysis.total}점)이 다릅니다. 사용한 시험지와 채점을 대조한 뒤 현재 채점으로 다시 저장해주세요.`)
  if (test.revision && row.taken_at.slice(0, 10) < test.revision) warnings.push('응시일이 현재 시험지 개정일보다 앞섭니다. 사용한 종이 시험지와 현재 문항이 같은지 대조해주세요. 당시 시험지 원본을 자동 복원한 분석은 아닙니다.')
  return { analysis, sourceKey, updatedAt: row.updated_at, storageReady: 'analysis_report' in row,
    status, needsRegrade, warnings, draft, versions: (store?.versions ?? []).map(v => ({ version: v.version, confirmedAt: v.confirmedAt, total: v.analysis.total })) }
}

export function publicLevelTestReportSnapshot(snapshot: LevelTestReportSnapshot): LevelTestReportSnapshot {
  // 학부모용 응답은 허용한 필드만 새 객체로 만든다. 내부 메모를 나중에 추가해도 노출되지 않는다.
  const a = snapshot.analysis
  return { version: snapshot.version, confirmedAt: snapshot.confirmedAt, sourceKey: snapshot.sourceKey,
    analysis: { analysisVersion: a.analysisVersion, studentName: a.studentName, testId: a.testId,
      testTitle: a.testTitle, testRevision: a.testRevision, grade: a.grade, form: a.form, takenAt: a.takenAt,
      total: a.total, max: a.max, summary: a.summary,
      ...(a.placement ? { placement: { level: a.placement.level, criteria: a.placement.criteria, evidence: a.placement.evidence } } : {}), suggestedPlan: a.suggestedPlan,
      items: a.items.map(q => ({ id: q.id, number: q.number, section: q.section, target: q.target,
        group: q.group, score: q.score, max: q.max, status: q.status, manual: q.manual,
        learningPoint: q.learningPoint, practice: q.practice, concept: q.concept })),
      sections: a.sections.map(s => ({ section: s.section, score: s.score, max: s.max, percent: s.percent,
        count: s.count, correct: s.correct, partial: s.partial, unanswered: s.unanswered })),
      strengths: a.strengths.map(e => ({ text: e.text, numbers: [...e.numbers] })),
      priorities: a.priorities.map(e => ({ text: e.text, numbers: [...e.numbers] })),
      ...(a.detailVersion === 2 && a.sectionDetails ? { detailVersion: 2 as const,
        sectionDetails: a.sectionDetails.map(d => ({ section: d.section, overview: d.overview,
          strengths: d.strengths.map(e => ({ text: e.text, numbers: [...e.numbers] })),
          needs: d.needs.map(e => ({ text: e.text, numbers: [...e.numbers] })), nextSteps: [...d.nextSteps] })) } : {}) },
    publicNote: snapshot.publicNote, planText: snapshot.planText }
}

export function storeLevelTestReport(test: LevelTest, row: LevelTestResultRow,
  values: { publicNote: string; internalMemo: string; planText: string }, confirm: boolean, savedAt: string): LevelTestReportStore {
  const analysis = buildLevelTestAnalysis(test, row), sourceKey = levelTestReportSourceKey(test, row)
  const before = readLevelTestReportStore(row.analysis_report)
  const versions = [...(before?.versions ?? [])]
  const latest = versions.at(-1)
  const identical = latest && latest.sourceKey === sourceKey && latest.publicNote === values.publicNote && latest.planText === values.planText
  if (confirm && !identical) versions.push({ version: versions.length + 1, confirmedAt: savedAt, sourceKey,
    analysis, publicNote: values.publicNote, planText: values.planText })
  return { schemaVersion: 1, draft: { ...values, sourceKey, savedAt }, versions }
}
