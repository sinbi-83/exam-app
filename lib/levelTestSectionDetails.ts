import { orderedItems, SECTION_LABELS } from '@/lib/levelTest'
import { learningTarget, specificAnswerObservation } from '@/lib/levelTestLearningTargets'
import { teacherGuidance } from '@/lib/levelTestTeacherGuidance'
import type { LevelTest, LevelTestResultRow } from '@/types/levelTest'
import type { LevelTestAnalysisItem, LevelTestAnalysisSection, LevelTestSectionDetail } from '@/types/levelTestReport'

type AnalysisRow = Pick<LevelTestResultRow, 'answers' | 'overrides'>

export function buildSectionDetails(test: LevelTest, row: AnalysisRow, items: LevelTestAnalysisItem[], sections: LevelTestAnalysisSection[]): LevelTestSectionDetail[] {
  const definitions = orderedItems(test)
  const facts = items.map((item, i) => ({ item, definition: definitions[i], target: learningTarget(test, definitions[i]) }))
  return sections.map(s => {
    const list = facts.filter(f => f.item.section === s.section), correct = list.filter(f => f.item.status === 'correct')
    const misses = list.filter(f => f.item.status === 'incorrect' || f.item.status === 'partial')
    const blank = list.filter(f => f.item.status === 'unanswered')
    const labels = [...new Set(correct.map(f => f.target.label))]
    const overview = `이번 ${SECTION_LABELS[s.section]} ${s.count}문항에서 ${s.score}/${s.max}점입니다. 정답 ${s.correct}문항${s.partial ? `, 부분점수 ${s.partial}문항` : ''}${blank.length ? `, 답안 미입력 ${blank.length}문항` : ''}을 확인했습니다.`
    const strengths = correct.length ? [{ text: `정답으로 확인한 학습 항목은 ${labels.slice(0, 8).join(', ')}${labels.length > 8 ? ' 등' : ''}입니다.${s.section === 'reading' && list.every(f => f.target.concept === 'reading-detail') ? ' 이번 문항은 주로 직접 제시된 정보를 확인하므로, 더 긴 글의 요약·복잡한 추론은 다른 자료에서 추가로 확인합니다.' : ''}`, numbers: correct.map(f => f.item.number) }]
      : [{ text: '현재 입력된 결과에서는 완전한 정답으로 확인된 문항이 없습니다. 실제 답안과 채점부터 확인하고 작은 단계로 연습합니다.', numbers: [] }]
    const needs = misses.map(f => {
      const observation = specificAnswerObservation(test, f.definition, row.answers[f.item.id])
      const status = f.item.status === 'partial' ? `부분점수 ${f.item.score}/${f.item.max}점` : '오답'
      return { text: `${f.item.number}번 · ${f.target.label} — ${status}. ${f.target.point}${observation ? ` ${observation}` : ''}${f.item.manual ? ' 수동 채점 항목이므로 실제 답안과 해당 배점 기준을 함께 확인합니다.' : ''}`, numbers: [f.item.number] }
    })
    if (blank.length) needs.push({ text: `${blank.map(f => f.item.number).join('·')}번은 답안 미입력 상태입니다. 학생이 풀지 않은 것인지 입력이 빠진 것인지 먼저 확인합니다. 미입력만으로 특정 문법의 부족이나 오류 원인을 판단하지 않습니다.`, numbers: blank.map(f => f.item.number) })
    if (s.section === 'writing') for (const miss of misses) {
      const related = facts.filter(f => f.definition.type === 'mc' && f.item.status === 'correct' && f.target.concept === miss.target.concept && !['other', 'writing-word'].includes(f.target.concept))
        .sort((a, b) => Number(b.item.section === 'grammar') - Number(a.item.section === 'grammar'))[0]
      if (related) needs.push({ text: `${related.item.number}번에서는 관련 표현을 보기에서 정확히 골랐지만, ${miss.item.number}번의 직접 쓰기는 ${miss.item.status === 'partial' ? '부분점수' : '오답'}로 기록됐습니다. 표현을 보고 고르는 수행과 필요한 요소를 스스로 갖추어 쓰는 수행을 구별해 지도합니다. 구체적인 실수는 실제 답안과 대조합니다.`, numbers: [related.item.number, miss.item.number] })
    }
    const nextSteps = misses.length ? [...new Set(misses.map(f => f.target.practice))].slice(0, 3)
      : blank.length ? ['원래 답안지를 대조해 미입력 항목을 먼저 확인하고, 필요한 경우 다시 입력·채점한 뒤 지도 계획을 정합니다.']
        : [s.section === 'reading' ? '답의 근거 문장을 표시하고 짧게 설명한 뒤, 새로운 지문에서도 스스로 적용하는지 확인합니다.' : s.section === 'writing' ? '맞힌 문항의 단서를 줄이고 내용·주어를 바꾼 문장에서도 스스로 쓸 수 있는지 확인합니다.' : '확인된 표현을 새로운 문장에 적용하고, 고르기에서 직접 쓰기로 이어가며 활용 범위를 넓힙니다.']
    return { section: s.section, overview, strengths, needs, nextSteps: nextSteps.map(teacherGuidance) }
  })
}
