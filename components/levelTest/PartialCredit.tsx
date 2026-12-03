import type { LevelTestItem } from '@/types/levelTest'

export function PartialCredit({ item, number, override, disabled, onChange }: {
  item: LevelTestItem; number: number; override: boolean | number | undefined; disabled?: boolean; onChange: (value: number | null) => void
}) {
  if (!item.rubric || item.type !== 'write') return null
  return <div className="flex w-full flex-wrap items-center gap-2 text-xs">
    <label>부분점수 <select aria-label={`${number}번 부분점수`} disabled={disabled} value={typeof override === 'number' ? String(override) : ''} onChange={e => onChange(e.target.value === '' ? null : Number(e.target.value))} className="ml-1 rounded border border-gray-300 px-2 py-1">
      <option value="">자동·맞음·틀림 사용</option>
      {Array.from({length: item.points+1},(_,p) => <option key={p} value={p}>{p} / {item.points}점</option>)}
    </select></label>
    <details><summary className="cursor-pointer text-blue-700">부분점수 기준</summary><p className="my-1">아래 배점 기준을 사용하고 같은 오류는 중복 감점하지 않습니다. 타당한 다른 답은 선생님이 판단해주세요.</p>{item.acceptedAnswerNote && <p className="my-1">허용답: {item.acceptedAnswerNote}</p>}<ul className="list-disc pl-5">{item.rubric.map((r,i) => <li key={i}>{r}</li>)}</ul></details>
  </div>
}
