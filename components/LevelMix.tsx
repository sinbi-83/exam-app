'use client'
import { levels, levelLabels, questionLabels, type MaterialLevel } from '@/config/learningLevels'
import { targets } from '@/lib/levelRatio'

export function LevelMix({level,total,onChange,actual,children}:{
  level: MaterialLevel, total:number, onChange:(level:MaterialLevel)=>void, actual?:number[], children?:React.ReactNode
}){
  const goal = targets(level,total)
  const colors = ['#457475','#234668','#92681e']
  return <div data-level-mix className="my-4 rounded-lg border border-[#d8d1c1] bg-[#fcfaf6] p-4 text-sm text-[#19324b] print:hidden">
    <div className="flex flex-wrap items-center gap-2">
      <strong className="mr-2">수업 수준별 추천 구성</strong>
      {levels.map(key=><button type="button" key={key} aria-pressed={key===level} className={'rounded-md border px-4 py-2 font-semibold '+(level===key?'border-[#1b344c] bg-[#1b344c] text-white':'border-[#d0d6dc] bg-white')} onClick={()=>onChange(key)}>{levelLabels[key]}</button>)}
      {children}
    </div>
    <div className="my-3 flex h-2 overflow-hidden rounded bg-gray-200">{goal.map((v,i)=><div key={i} style={{width:(total?v*100/total:0)+'%',background:colors[i]}}/>)}</div>
    <div className="flex flex-wrap gap-x-5 gap-y-1">
      <strong>목표 {total}문항</strong>
      {goal.map((n,i)=><span key={i} style={{color:colors[i]}}>{questionLabels[i]} <b>{n}</b>개{actual && '  · 선택 '+actual[i]+'개'}</span>)}
    </div>
    {actual && goal.some((n,i)=>n>actual[i]) && <p role="status" className="mt-2 text-amber-900">목표까지 {goal.flatMap((n,i)=>n>actual[i]?[questionLabels[i]+' '+(n-actual[i])+'개']:[]).join(' · ')} 부족합니다.</p>}
  </div>
}
