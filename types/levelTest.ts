// 레벨테스트 (2026-10-25): 학년(초3~고3)마다 A형(초급~중급) · B형(중급~고급) 시험지.
// 시험지 내용은 data/level-tests/*.json (Claude Code 가 직접 작성, API 호출 없음), 응시 결과만 DB(level_test_results)에 저장한다.

export type LevelTestForm = 'A' | 'B'
export type LevelTestSection = 'vocab' | 'grammar' | 'reading' | 'writing'

// mc = 객관식(초·중등 4지, 개정 고등 5지) / write = 단어 쓰기·조건 영작
export interface LevelTestItem {
  id: string // 시험지 안에서 고유 (예: "v1")
  section: LevelTestSection
  difficulty: 1 | 2 | 3 // 시험지 안에서의 난이도 (1 쉬움 · 3 어려움)
  type: 'mc' | 'write'
  prompt: string // 문제 (한국어 지시문 + 영어)
  stimulus?: string // 문제 아래에 크게 보여 줄 그림(이모지)·단어·문장
  passageId?: string // 독해 지문 (passages 의 id)
  choices?: string[]
  answer: number | string
  accept?: string[]
  hint?: string // 쓰기 문항 안내 (예: "첫 글자 c")
  points: number
  explanation: string
  rubric?: string[] // 쓰기 부분점수 기준. 각 항목에 배점을 명시
  writingWords?: number // 조건 영작의 단어 수 (문장부호 제외)
  writingWordRange?: [number, number] // 대체 구조·축약형을 허용하는 영작의 단어 수 범위
  acceptedAnswerNote?: string // 긴 허용답 목록 대신 교사용으로 표시할 안내
  learningTarget?: { label: string; concept: string; point: string; practice: string }
}

export interface LevelTestPassage {
  id: string
  title?: string
  text: string
}

export interface LevelTest {
  id: string // "e3-A"
  grade: string // "초3"
  form: LevelTestForm
  title: string
  description: string
  timeMinutes: number
  revision?: string // 개정된 문항과 이전 기기 임시 답안을 구분
  reference?: { title: string; url: string } // 유형 참고 자료. 새 지문의 원문 출처가 아님
  profile?: string // 이 시험에서 확인하는 범위
  passages: LevelTestPassage[]
  items: LevelTestItem[]
}

// 학생이 고른/쓴 답: mc = 보기 번호, write = 쓴 글자. 안 푼 문항은 없음
export type LevelTestAnswers = Record<string, number | string>
// 쓰기 문항을 선생님이 직접 맞음/틀림으로 바꾼 것
export type LevelTestOverrides = Record<string, boolean | number>

export interface LevelTestSectionScore {
  section: LevelTestSection
  score: number
  max: number
  correct: number
  count: number
}

export interface LevelTestScore {
  total: number
  max: number
  percent: number
  sections: LevelTestSectionScore[]
  correctIds: string[]
  itemScores?: Record<string, number> // 부분점수 포함. 이전 저장 결과에는 없을 수 있음
}

export interface LevelTestRecommendation {
  band: string // 추천 반 (4단계: 학교형 / 일반학원형 / 상위학원형 / 선행형, 또는 기초반)
  summary: string // 한 줄 판정
  advice: string // 다음 할 일 (B형 추가 응시 권장 등)
}

// DB 한 줄 (level_test_results)
export interface LevelTestResultRow {
  id: string
  test_id: string
  grade: string
  form: LevelTestForm
  student_id: string | null
  student_name: string
  mode: 'paper' | 'online'
  answers: LevelTestAnswers
  overrides: LevelTestOverrides
  score: LevelTestScore
  recommendation: LevelTestRecommendation
  memo: string | null
  taken_at: string
  created_at: string
  updated_at: string
  // 선생님이 확인한 때 (비면 확인 전) — report-status-level-test-review-migration.sql 실행 전에는 없음
  reviewed_at?: string | null
  analysis_report?: import('./levelTestReport').LevelTestReportStore | null
}
