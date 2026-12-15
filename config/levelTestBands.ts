// 레벨테스트 추천 반 기준표 (2026-10-25 기본값 — 실제 응시 결과를 보며 향미 선생님이 조정).
// 점수는 100점 만점 백분율. 위에서부터 처음 맞는 구간을 쓴다 (min 이상).
// 교재 추천용이며 총점으로 영역별 수준을 자동 기록하지 않는다.

import type { LevelTestForm } from '@/types/levelTest'

export interface LevelTestBand {
  min: number
  band: string
  summary: string
  advice: string
}

export const LEVEL_TEST_BANDS: Record<LevelTestForm, LevelTestBand[]> = {
  A: [
    { min: 85, band: '중급 · 현행', summary: '현재 학년의 기본기를 안정적으로 보여주었어요.', advice: 'B형에서 고급 자료를 다룰 수 있는지도 확인하세요.' },
    { min: 65, band: '중급 · 현행', summary: '현재 학년의 기본기를 갖추고 있어요.', advice: '중급 자료로 시작해 틀린 영역을 보완하세요.' },
    { min: 40, band: '기초 · 현행', summary: '기본 단어와 문장을 이해하는 데 일부 도움이 필요해요.', advice: '현재 학년의 기초 자료로 연습하세요.' },
    { min: 0, band: '기초 · 이전 학년 보강', summary: '이전 학년에서 다시 확인할 내용을 찾아보세요.', advice: '이전 학년의 기초 단어와 기본 문장부터 확인하세요.' },
  ],
  B: [
    { min: 80, band: '고급 · 선행 검토', summary: '현재 학년의 고급 자료에 도전하고 다음 학년 내용도 일부 확인해 볼 수 있어요.', advice: '다음 학년의 어휘와 문법을 짧게 확인한 뒤 영역별로 선행 여부를 정하세요.' },
    { min: 60, band: '고급 · 현행', summary: '현재 학년의 복잡한 문제도 해결했어요.', advice: '고급 자료를 활용해 풀이의 근거를 설명하도록 도와주세요.' },
    { min: 35, band: '중급 · 현행', summary: '기본기를 바탕으로 응용 연습이 필요해요.', advice: '중급 자료에서 응용과 심화 문항을 조금씩 늘려 가세요.' },
    { min: 0, band: '기초 · 현행 확인', summary: 'B형으로는 출발 수준을 정하기 어려워요.', advice: 'A형을 추가로 풀고 영역별로 필요한 자료를 확인하세요.' },
  ],
}

// 영역별 강점·약점 기준 (영역 백분율)
export const LEVEL_TEST_STRENGTH_MIN = 80
export const LEVEL_TEST_WEAKNESS_MAX = 59
