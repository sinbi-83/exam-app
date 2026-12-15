'use client'
import {useEffect,useState} from 'react'
import {areas,levels,levelLabels,scopes,scopeLabel,type GrowthEntry,type StudyArea} from '@/config/learningLevels'
import Link from 'next/link'

export default function Growth({id}:{id:string}) {
  const url='/api/students/'+encodeURIComponent(id)+'/growth'
  const [rows,setRows]=useState<GrowthEntry[]>([])
  const [ready,setReady]=useState(false)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [area,setArea]=useState<StudyArea>('독해')
  useEffect(()=>{
    const ctrl=new AbortController()
    fetch(url,{signal:ctrl.signal}).then(async r=>{
      if(!r.ok) throw Error()
      const {data,available}=await r.json()
      if(ctrl.signal.aborted || available===false)return
      setRows(data.sort((a:GrowthEntry,b:GrowthEntry)=>b.created_at.localeCompare(a.created_at)))
      setReady(true)
    }).catch(()=>{if(!ctrl.signal.aborted)setMessage('성장 기록을 불러올 수 없습니다. 기존 학생 정보는 그대로 유지됩니다.')})
    return ()=>ctrl.abort()
  },[url])
  const history=rows.filter(r=>r.area===area)
  const [notes,setNotes]=useState<Partial<Record<StudyArea,string>>>({})
  const date=(r:GrowthEntry)=>new Date(r.created_at).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'})
  if(!ready) return message ? <p role="status" className="print:hidden">{message}</p> : null
  return <section className="learning-panel print:hidden" data-growth>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2>영역별 학습 수준과 성장 기록</h2>
      <span className="rounded border border-[#dfd1b7] px-2 py-1 text-xs text-[#765922]">선생님 전용</span>
    </div>
    <p className="my-2 text-sm text-slate-600">영역을 골라 교재 수준과 학습 범위를 기록하세요. 현행은 학생의 현재 학년 범위입니다.</p>
    <div className="my-4 grid grid-cols-2 gap-2 md:grid-cols-4">
      {areas.map(k=>{
        const r=rows.find(x=>x.area===k)
        return <button type="button" key={k} aria-pressed={k===area} onClick={()=>{setArea(k);setMessage('')}} disabled={!ready||busy} className={'rounded-lg border p-3 text-left '+(k===area?'border-[#ad8138] bg-[#faf6eb]':'border-slate-200 bg-white')}>
          <b className="text-sm text-slate-600">{k}</b>
          <div className="my-2 font-bold text-[#183653]">{r?levelLabels[r.material_level]+' · '+r.scope:'기록 전'}</div>
          <span className="text-xs text-slate-500">{r?r.grade+' 기준 · '+date(r):'관찰 후 기록하세요'}</span>
        </button>
      })}
    </div>
    {ready && <>
      <form key={area} onSubmit={async e=>{
        e.preventDefault()
        if(busy)return
        const form=e.currentTarget, data=Object.fromEntries(new FormData(form))
        setBusy(true)
        try{
          const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,area})})
          const j=await r.json()
          if(!r.ok || !j.data)throw Error()
          setRows(old=>[j.data,...old].slice(0,100))
          setMessage(area+' 성장 기록을 저장했습니다.')
          setNotes(old=>({...old,[area]:""}))
        }catch{setMessage('저장되지 않았습니다. 입력 내용을 확인하고 다시 시도하세요.')}
        finally{setBusy(false)}
      }}>
        <fieldset disabled={busy} className="flex flex-wrap items-end gap-3 text-sm">
          <label>{area} 교재 수준<select required name="material_level" className="mt-1 block rounded border p-2" defaultValue={history[0]?.material_level??''}><option value="">수준 선택</option>{levels.map(k=><option key={k} value={k}>{levelLabels[k]}</option>)}</select></label>
          <label>학습 범위<select required name="scope" className="mt-1 block rounded border p-2" defaultValue={history[0]?.scope??''}><option value="">범위 선택</option>{scopes.map(k=><option key={k} value={k}>{scopeLabel(k)}</option>)}</select></label>
          <label className="min-w-[12rem] flex-1">관찰한 변화와 다음 지도<input className="mt-1 block w-full rounded border p-2" name="observation" value={notes[area]??""} onChange={e=>setNotes({...notes,[area]:e.target.value})} maxLength={300} required placeholder="혼자 해낸 부분과 다음 연습을 적어주세요"/></label>
          <button className="rounded bg-[#193550] px-4 py-2 text-white">{busy?'저장 중':'기록 추가'}</button>
        </fieldset>
      </form>
      <div className="mt-4 flex flex-wrap justify-between text-sm"><b>{area} 기록 · 전체 최근 100건에서 보기</b><Link className="underline" href={history.length ? "/create/mixed?mix="+history[0].material_level : "/create/mixed"}>혼합 시험 만들기 →</Link></div>
      <ul className="mt-2 max-h-56 overflow-auto text-sm">{history.map(r=><li key={r.id} className="border-t py-2 leading-6"><span className="mr-3 text-xs text-slate-500">{date(r)} · {r.grade}</span><b>{levelLabels[r.material_level]} · {r.scope}</b>　<span className="break-words">{r.observation}</span></li>)}</ul>
    </>}
    <div role="status" className="mt-2 text-xs text-slate-600">{message}</div>
  </section>
}
