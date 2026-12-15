import { levels, levelLabels, archiveLabel, questionRank } from '../config/learningLevels.ts'

// 파일에 저장된 식별자는 유지하되, 새 자료는 세 수준으로 만든다.
export const setLabels: Record<string,string> = { ...levelLabels, prestudy: archiveLabel }
export function passageKeys(parts: Record<string, unknown>) {
  if (!parts || typeof parts !== 'object' || Array.isArray(parts)) throw Error('수준별 자료가 없습니다.')
  const keys = 'prestudy' in parts ? [...levels, 'prestudy' as const] : [...levels]
  if (keys.some(k => !parts[k]) || Object.keys(parts).length !== keys.length)
    throw Error('기초·중급·고급의 자료 구성 또는 기존 선행 자료를 확인하세요.')
  return keys
}
export function verifyItemLevels(data: {questions: unknown[], essays: unknown[]}, legacy = false) {
  for (const items of [data.questions, data.essays]) {
    if (!Array.isArray(items)) throw Error('문제와 서술형을 확인하세요.')
    for (const [i, item] of items.entries()) {
      if (!item || typeof item !== 'object') throw Error('잘못된 문항입니다.')
      const value = 'questionLevel' in item ? item.questionLevel : undefined
      if (!(legacy && value === undefined) && !questionRank(value))
        throw Error((items === data.questions ? '문제 ' : '서술형 ') + (i+1) + '번 난이도는 기본·응용·심화 중 하나를 지정하세요.')
    }
  }
}
