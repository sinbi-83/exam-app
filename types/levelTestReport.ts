import type { LevelTestForm, LevelTestSection } from './levelTest'

export type AnalysisItemStatus = 'correct' | 'partial' | 'incorrect' | 'unanswered'

export interface LevelTestAnalysisItem {
  id: string
  number: number
  section: LevelTestSection
  target: string
  group: string
  score: number
  max: number
  status: AnalysisItemStatus
  manual: boolean
  learningPoint?: string
  practice?: string
  concept?: string
}

export interface LevelTestAnalysisSection {
  section: LevelTestSection
  score: number
  max: number
  percent: number
  count: number
  correct: number
  partial: number
  unanswered: number
}

export interface LevelTestAnalysisEvidence {
  text: string
  numbers: number[]
}

export interface LevelTestSectionDetail {
  section: LevelTestSection
  overview: string
  strengths: LevelTestAnalysisEvidence[]
  needs: LevelTestAnalysisEvidence[]
  nextSteps: string[]
}

export interface LevelTestAnalysis {
  analysisVersion: 1
  studentName: string
  testId: string
  testTitle: string
  testRevision: string | null
  grade: string
  form: LevelTestForm
  takenAt: string
  total: number
  max: number
  items: LevelTestAnalysisItem[]
  sections: LevelTestAnalysisSection[]
  placement?: { level: string; criteria: string; evidence: string }
  summary: string
  strengths: LevelTestAnalysisEvidence[]
  priorities: LevelTestAnalysisEvidence[]
  suggestedPlan: string
  detailVersion?: 2
  sectionDetails?: LevelTestSectionDetail[]
}

export interface LevelTestReportDraft {
  publicNote: string
  internalMemo: string
  planText: string
  sourceKey: string
  savedAt: string
}

// 학부모용 확정본에는 내부 메모·원본 답안·다른 학생 정보가 들어가지 않는다.
export interface LevelTestReportSnapshot {
  version: number
  confirmedAt: string
  sourceKey: string
  analysis: LevelTestAnalysis
  publicNote: string
  planText: string
}

export interface LevelTestReportStore {
  schemaVersion: 1
  draft: LevelTestReportDraft
  versions: LevelTestReportSnapshot[]
}

export interface LevelTestReportView {
  analysis: LevelTestAnalysis
  sourceKey: string
  updatedAt: string
  storageReady: boolean
  status: 'draft' | 'review' | 'confirmed' | 'stale'
  needsRegrade: boolean
  warnings: string[]
  draft: LevelTestReportDraft
  versions: { version: number; confirmedAt: string; total: number }[]
}
