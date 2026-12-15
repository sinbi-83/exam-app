'use client'
import { LevelMix } from '@/components/LevelMix'
import { targets } from '@/lib/levelRatio'
import { levels, type MaterialLevel } from '@/config/learningLevels'

import { useEffect, useState } from 'react'
import { grammarGoals, grammarPractice, grammarReviewKey, selectGrammarItems, isNewGrammarItem, type PracticeItem } from '@/lib/grammarWorksheet'
import teacherApprovals from '@/config/grammarReviewApprovals.json'

const REVIEW_STORAGE = 'bostons-grammar-review-v1'

export default function GrammarPracticePage() {
  const [goals, setGoals] = useState<string[]>(grammarGoals.map(g => g.id))
  const [activity, setActivity] = useState('all')
  const [difficulty, setDifficulty] = useState('all')
  const [reviewFilter, setReviewFilter] = useState('all')
  const [selected, setSelected] = useState<string[]>([])
  const [teacher, setTeacher] = useState(false)
  const [title, setTitle] = useState('to부정사 보충 학습지')
  const [reviews, setReviews] = useState<Record<string, boolean>>({})
  const [reviewing, setReviewing] = useState<string[]>([])
  const [storageMessage, setStorageMessage] = useState('')
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(REVIEW_STORAGE) || '{}')
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
        setReviews(Object.fromEntries(Object.entries(saved).filter(([,v]) => typeof v === 'boolean')))
      }
    } catch { setStorageMessage('저장된 검수 기록을 읽지 못했습니다. 이 화면의 변경은 다시 확인해주세요.') }
  }, [])
  function approved(q: PracticeItem) {
    const override = reviews[grammarReviewKey(q)]
    return typeof override === 'boolean' ? override : (teacherApprovals as Record<string, boolean>)[grammarReviewKey(q)] === true
  }
  function markReviewed(q: PracticeItem, done: boolean) {
    const next = { ...reviews, [grammarReviewKey(q)]: done }
    setReviews(next)
    try { localStorage.setItem(REVIEW_STORAGE, JSON.stringify(next)); setStorageMessage('검수 상태를 현재 브라우저에 저장했습니다.') }
    catch { setStorageMessage('검수 상태를 저장하지 못했습니다. 지금 화면에만 반영되며 새로 열면 유지되지 않습니다.') }
  }
  const candidates = selectGrammarItems(goals, activity).filter(q =>
    (difficulty === 'all' || q.difficulty === difficulty) &&
    (reviewFilter === 'all' || (reviewFilter === 'pending' && !approved(q)) || (reviewFilter === 'done' && approved(q)) || (reviewFilter === 'new' && isNewGrammarItem(q))))
  const [mix,setMix]=useState<MaterialLevel>('academy')
  useEffect(()=>{
    const requested=new URLSearchParams(window.location.search).get("mix")
    const preset=levels.find(k=>k===requested)
    if(preset) setMix(preset)
  },[])
  const [amount,setAmount]=useState(10)
  const labels=['기본','응용','심화']
  const chooseMix=()=>{
    const goal=targets(mix,amount)
    const chosen=labels.flatMap((label,i)=>{
      const pool=candidates.filter(q=>q.difficulty===label)
      for(let x=pool.length-1;x>0;x--){
        const y=Math.floor(Math.random()*(x+1))
        ;[pool[x],pool[y]]=[pool[y],pool[x]]
      }
      return pool.slice(0,goal[i]).map(q=>q.fixtureId)
    })
    setSelected(chosen)
  }
  const questions = candidates.filter(q => selected.includes(q.fixtureId))
  function toggleGoal(id: string) {
    setGoals(old => old.includes(id) ? old.filter(x => x !== id) : [...old, id])
    setSelected([])
  }
  return (
    <div className="grammar-workspace mx-auto max-w-5xl">
      <div className="worksheet-controls space-y-5">
        <header>
          <p className="text-sm text-amber-700">선생님 검수용 · 시험 기능</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-800">문법 학습지</h1>
          <p className="mt-2 text-sm text-slate-600">to부정사 세부 목표를 고르고, 문항을 확인한 뒤 인쇄하세요.</p>
          <p className="mt-2 rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">총 60문항 · 기본·응용·심화는 출제 기준상 예상 난이도이며 선생님 검수로 조정합니다. 기존 9문항은 내용 검수 완료, 새 51문항은 검수 대기입니다. 학년이나 수업 수준(기초·중급·고급)과 별도로 정합니다.</p>
          <p className="mt-3 text-sm text-slate-700">전체 {grammarPractice.length}문항 · 검수 완료 {grammarPractice.filter(approved).length} · 검수 대기 {grammarPractice.filter(q => !approved(q)).length}</p>
          <p className="mt-1 text-xs text-slate-600">기존 9문항은 선생님이 대화에서 내용 검수 완료하셨습니다. 추가 검수 상태는 이 브라우저에만 저장되며 다른 PC와 공유되지 않습니다. 브라우저 데이터를 지우면 추가 기록이 초기화됩니다. 학생 자료와 문항 선택은 저장하지 않습니다.</p>
          {storageMessage && <p role="status" className="mt-2 text-sm text-blue-800">{storageMessage}</p>}
        </header>
        <section className="rounded-lg border bg-white p-5" aria-labelledby="goal-heading">
          <h2 id="goal-heading" className="mb-3 font-bold">1. 문법 목표 선택</h2>
          <div className="grid gap-3 sm:grid-cols-3">{grammarGoals.map(g => <label key={g.id} className={`cursor-pointer rounded border p-3 ${goals.includes(g.id) ? 'border-amber-600 bg-amber-50' : ''}`}>
            <input type="checkbox" checked={goals.includes(g.id)} onChange={() => toggleGoal(g.id)} className="mr-2" />
            <span className="font-semibold">{g.label}</span><span className="mt-2 block text-xs text-slate-600">{g.description}</span>
          </label>)}</div>
          <label className="mt-4 block text-sm">활동 형태 <select className="ml-2 rounded border p-2" value={activity} onChange={e => { setActivity(e.target.value); setSelected([]) }}>
            <option value="all">전체</option>{['고르기', '조건 영작', '문장 전환'].map(a => <option key={a}>{a}</option>)}
          </select></label>
          <div className="mt-3 flex flex-wrap gap-4">
            <label className="text-sm">난이도 <select className="ml-2 rounded border p-2" value={difficulty} onChange={e => { setDifficulty(e.target.value); setSelected([]) }}><option value="all">전체</option>{['기본','응용','심화'].map(d => <option key={d}>{d}</option>)}</select></label>
            <label className="text-sm">검수 상태 <select className="ml-2 rounded border p-2" value={reviewFilter} onChange={e => { setReviewFilter(e.target.value); setSelected([]) }}><option value="all">전체</option><option value="new">새 문항만</option><option value="pending">검수 대기만</option><option value="done">검수 완료만</option></select></label>
          </div>
        </section>
        <LevelMix level={mix} total={amount} onChange={setMix} actual={questions.length ? labels.map(label=>questions.filter(q=>q.difficulty===label).length) : undefined}>
          <select className="rounded border bg-white p-2" aria-label="추천 문항 수" value={amount} onChange={e=>setAmount(Number(e.target.value))}>{[5,10,15,20].map(n=><option key={n} value={n}>{n}문항</option>)}</select>
          <button type="button" className="rounded bg-[#1b344c] px-3 py-2 text-white" onClick={chooseMix}>추천 비율로 선택</button>
          <p className="w-full text-xs">현재 검색 범위에서 선택을 새로 합니다. 검수된 자료만 쓰려면 검수 상태에서 ‘검수 완료만’을 선택하세요.</p>
          {labels.every((label,i)=>!candidates.some(q=>q.difficulty===label) || !targets(mix,amount)[i]) && <p className="text-amber-900">조건에 맞는 문항이 없습니다.</p>}
        </LevelMix>
        <section className="rounded-lg border bg-white p-5" aria-labelledby="question-heading">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 id="question-heading" className="font-bold">2. 문항 확인 · 선택</h2>
            <button type="button" disabled={!candidates.length} onClick={() => setSelected(candidates.map(q => q.fixtureId))} className="rounded border px-3 py-2 text-sm disabled:opacity-40">현재 문항 전체 선택</button></div>
          <p role="status" className="my-3 text-sm text-slate-600">검색 {candidates.length}문항 · 선택 {questions.length}문항. 각 목표 20문항(고르기 8 · 조건 영작 6 · 문장 전환 6). 부족한 문항을 자동 생성하지 않습니다.</p>
          {!candidates.length && <p className="py-5 text-center text-slate-500">조건에 맞는 문항이 없습니다. 문법 목표·난이도·검수 상태를 확인해주세요.</p>}
          <div className="space-y-3">{candidates.map(q => <article key={q.fixtureId} className="rounded border p-4">
            <div className="mb-3 flex flex-wrap items-center gap-2"><span className={`inline-block rounded-full border px-3 py-1 text-xs font-semibold ${approved(q) ? 'border-green-300 bg-green-50 text-green-800' : reviewing.includes(q.fixtureId) ? 'border-blue-300 bg-blue-50 text-blue-800' : 'border-amber-300 bg-amber-50 text-amber-900'}`}>{approved(q) ? '검수 완료' : reviewing.includes(q.fixtureId) ? '검수 중' : '검수 대기'}</span>
              <span className="rounded border px-2 py-1 text-xs font-bold">{q.difficulty}</span>{isNewGrammarItem(q) && <span className="text-xs text-blue-800">새 문항</span>}
              <span className="text-xs text-slate-500">{q.fixtureId}</span>
              <button type="button" onClick={() => markReviewed(q, !approved(q))} className="ml-auto rounded border border-green-700 px-3 py-2 text-sm font-semibold text-green-900">{approved(q) ? '검수 대기로 되돌리기' : '검수 완료로 표시'}</button>
            </div>
            <label className="flex cursor-pointer items-start gap-2"><input type="checkbox" checked={selected.includes(q.fixtureId)} onChange={() => setSelected(old => old.includes(q.fixtureId) ? old.filter(x => x !== q.fixtureId) : [...old, q.fixtureId])} className="mt-1" />
              <span><span className="mb-2 block text-xs text-amber-800">{grammarGoals.find(g => g.id === q.goal)?.label} · {q.activity}</span><span className="whitespace-pre-line text-sm">{q.prompt}</span></span></label>
            {q.choices && <ol className="mt-2 space-y-1 pl-6 text-sm">{q.choices.map((v,i) => <li key={v}>{['①','②','③','④','⑤'][i]} {v}</li>)}</ol>}
            <details className="mt-3 text-sm" onToggle={e => { const open = e.currentTarget.open; setReviewing(old => open ? [...new Set([...old, q.fixtureId])] : old.filter(id => id !== q.fixtureId)) }}><summary className="cursor-pointer text-blue-800">검수 · 정답·해설·채점 기준 보기</summary><p className="mt-2">정답: {q.answer}</p><p>{q.explanation}</p><p className="text-slate-600">{q.rubric}</p>
              <p className="mt-2 text-slate-600">예상 난이도: {q.difficulty} · {q.difficultyReason}</p>
            </details>
          </article>)}</div>
        </section>
        <section className="rounded-lg border bg-white p-5">
          <h2 className="mb-3 font-bold">3. 미리보기 · 인쇄</h2>
          <label className="block text-sm">학습지 제목<input maxLength={80} value={title} onChange={e => setTitle(e.target.value)} className="ml-2 w-full max-w-md rounded border p-2" /></label>
          <label className="my-3 block text-sm"><input type="checkbox" checked={teacher} onChange={e => setTeacher(e.target.checked)} className="mr-2" />교사용 정답·해설 포함 (학생용 인쇄 시 해제)</label>
          <button type="button" disabled={!questions.length} onClick={() => window.print()} className="rounded bg-slate-800 px-5 py-2 text-white disabled:opacity-40">{teacher ? '교사용' : '학생용'} 인쇄 / PDF 저장</button>
          <p className="mt-2 text-xs text-slate-500">브라우저 인쇄 창에서 A4를 선택하세요. 시험지 보관함·학생 결과 저장은 이번 시험 범위에 포함되지 않습니다.</p>
        </section>
      </div>
      <section className="worksheet-output mt-6 rounded border bg-white p-6" aria-label="학습지 미리보기">
        <p className="mb-2 text-xs text-slate-500">보스턴S영어 · 검토용 예제 · {teacher ? '교사용' : '학생용'}</p>
        <h2 className="break-words text-xl font-bold">{title.trim() || '문법 보충 학습지'}</h2>
        <p className="my-3 border-b pb-3 text-sm">이름: ____________________　 총 {questions.length}문항</p>
        {!questions.length && <p className="text-sm text-slate-500">문항을 선택하면 이곳에 학습지가 표시됩니다.</p>}
        {questions.map((q,i) => <article key={q.fixtureId} className="worksheet-question mb-6">
          <p className="mb-1 text-xs text-slate-600">{teacher && q.difficulty+" · "}{grammarGoals.find(g => g.id === q.goal)?.label} · {q.activity}</p>
          <p className="mb-2 whitespace-pre-line text-sm leading-6"><strong>{i+1}. </strong>{q.prompt}</p>
          {q.choices && <ol className="space-y-1 text-sm">{q.choices.map((v,j) => <li key={v}>{['①','②','③','④','⑤'][j]} {v}</li>)}</ol>}
          <p className="mt-4 text-sm">답: __________________________________________________</p>
          {teacher && <div className="mt-3 rounded bg-slate-50 p-3 text-sm"><p><b>정답:</b> {q.answer}</p><p>{q.explanation}</p><p><b>채점:</b> {q.rubric}</p></div>}
        </article>)}
      </section>
      <style jsx global>{`
        @page { size: A4; margin: 16mm; }
        @media print {
          body * { visibility: hidden !important; }
          .worksheet-output, .worksheet-output * { visibility: visible !important; }
          .worksheet-controls { display: none !important; }
          .worksheet-output { position: absolute; left: 0; top: 0; width: 100%; margin: 0 !important; padding: 0 !important; border: 0 !important; color: black; background: white; }
          .worksheet-question { break-inside: avoid; page-break-inside: avoid; }
        }
      `}</style>
    </div>
  )
}
