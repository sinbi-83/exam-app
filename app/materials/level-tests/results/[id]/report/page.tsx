'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { buildParentReportBlocks, type ReportBrand } from '@/components/levelTest/ParentReportDocument'
import { SECTION_LABELS } from '@/lib/levelTest'
import type { LevelTestReportSnapshot, LevelTestReportView } from '@/types/levelTestReport'

type ReportTab = 'preview' | 'details' | 'review'

export default function LevelTestParentReportPage() {
  const { id } = useParams<{ id: string }>()
  const [view, setView] = useState<LevelTestReportView | null>(null)
  const [brand, setBrand] = useState<ReportBrand>({ academy_name: null, logo_url: null })
  const [loading, setLoading] = useState(true), [busy, setBusy] = useState(false)
  const [error, setError] = useState(''), [message, setMessage] = useState('')
  const [publicNote, setPublicNote] = useState(''), [internalMemo, setInternalMemo] = useState(''), [planText, setPlanText] = useState('')
  const [reviewed, setReviewed] = useState(false), [includeDetails, setIncludeDetails] = useState(false), [tab, setTab] = useState<ReportTab>('preview')
  const dirty = !!view && (publicNote !== view.draft.publicNote || internalMemo !== view.draft.internalMemo || planText !== view.draft.planText)
  const publicDirty = !!view && (publicNote !== view.draft.publicNote || planText !== view.draft.planText)

  const load = useCallback(async (preserve = false) => {
    setLoading(true); setError('')
    try {
      const response = await fetch(`/api/level-tests/results/${id}/report`), j = await response.json()
      if (!response.ok) throw new Error(j.error || '분석을 불러오지 못했습니다.')
      const next = j.data as LevelTestReportView
      setView(next)
      if (!preserve) { setPublicNote(next.draft.publicNote); setInternalMemo(next.draft.internalMemo); setPlanText(next.draft.planText) }
      else setMessage('입력 중인 의견은 유지했습니다. 최신 채점과 함께 다시 확인해주세요.')
      setReviewed(false)
    } catch (e) { setError(e instanceof Error ? e.message : '분석을 불러오지 못했습니다.') }
    finally { setLoading(false) }
  }, [id])
  useEffect(() => { void load(); fetch('/api/settings/academy').then(r => r.json()).then(j => { if (j.data) setBrand(j.data) }).catch(() => {}) }, [load])
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  async function save(action: 'save' | 'confirm') {
    if (!view || busy) return
    setBusy(true); setError(''); setMessage('')
    try {
      const response = await fetch(`/api/level-tests/results/${id}/report`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, publicNote, internalMemo, planText, reviewed, expectedUpdatedAt: view.updatedAt, expectedSourceKey: view.sourceKey }) })
      const j = await response.json()
      if (!response.ok) throw new Error(j.error || '보고서를 저장하지 못했습니다.')
      const next = j.data as LevelTestReportView
      setView(next); setPublicNote(next.draft.publicNote); setInternalMemo(next.draft.internalMemo); setPlanText(next.draft.planText)
      setReviewed(action === 'confirm')
      setMessage(action === 'confirm' ? '보고서를 확정했습니다. 학부모용 인쇄·PDF를 열 수 있어요.' : '의견과 계획을 저장했습니다. 확인 후 보고서를 확정해주세요.')
    } catch (e) { setError(e instanceof Error ? e.message : '저장하지 못했습니다.') }
    finally { setBusy(false) }
  }

  const latest = view?.versions.at(-1)
  const confirmed = !!view && view.status === 'confirmed' && !publicDirty && !view.needsRegrade
  const status = view ? publicDirty ? latest ? '재검수 필요' : '검수 중' : { draft: '초안', review: '검수 중', confirmed: '확정', stale: '재검수 필요' }[view.status] : ''
  const blocks = useMemo(() => {
    if (!view) return []
    const preview: LevelTestReportSnapshot = { version: latest?.version ?? 0,
      confirmedAt: latest?.confirmedAt ?? view.analysis.takenAt, sourceKey: view.sourceKey,
      analysis: view.analysis, publicNote, planText }
    return buildParentReportBlocks(preview, brand, false, !confirmed)
  }, [view, publicNote, planText, brand, confirmed, latest?.version, latest?.confirmedAt])

  if (loading && !view) return <p className="py-20 text-center text-sm text-gray-400">답안에서 영역별 분석을 만드는 중…</p>
  if (!view) return <div className="py-16 text-center"><p className="text-sm text-red-600">{error || '결과를 찾을 수 없습니다.'}</p><Link href={`/materials/level-tests/results/${id}`} className="mt-4 inline-block text-sm text-blue-700 underline">채점 결과로 돌아가기</Link></div>

  return <>
    <style>{`@media print { .parent-report-editor { display: none !important; } .parent-report-print-guide { display: block !important; } }`}</style>
    <p className="parent-report-print-guide hidden p-8">보고서를 확정한 뒤 ‘학부모용 인쇄·PDF’ 버튼에서 출력해주세요.</p>
    <div className="parent-report-editor mx-auto max-w-5xl pb-12">
    <div className="mb-4 flex flex-wrap items-center gap-3"><div><Link href={`/materials/level-tests/results/${id}`} className="text-xs text-gray-500 hover:underline">← 채점 결과</Link><h1 className="mt-1 text-xl font-bold text-[#1c344c]">학부모용 영역별 분석 보고서</h1><p className="mt-1 text-sm text-gray-500">{view.analysis.studentName} · {view.analysis.testTitle}</p></div><span className={`rounded-full border px-3 py-1 text-sm font-semibold ${confirmed ? 'border-green-200 bg-green-50 text-green-800' : 'border-amber-200 bg-amber-50 text-amber-900'}`}>{status}</span>
      <Link href={`/materials/level-tests/results/${id}`} target="_blank" rel="noopener noreferrer" className="ml-auto rounded border border-gray-300 bg-white px-3 py-2 text-sm">채점 보기·수정 ↗</Link>
    </div>
    {!view.storageReady && <p className="mb-4 rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">보고서 저장 준비가 아직 끝나지 않았습니다. 담당자에게 알려주세요. 입력한 의견은 저장 준비 후 확정할 수 있습니다.</p>}
    {view.warnings.length > 0 && <div role="note" className="mb-4 rounded border border-amber-300 bg-amber-50 p-3 text-sm leading-6 text-amber-900">{view.warnings.map(text => <p key={text}>{text}</p>)}{view.needsRegrade && <p className="mt-2">‘채점 보기·수정’에서 문항을 대조하고 ‘확인한 채점 다시 저장’을 눌러주세요. 이후 이 화면의 최신 내용을 다시 불러와주세요.</p>}</div>}
    {(view.status === 'stale' || publicDirty && latest) && <p className="mb-4 rounded border border-amber-300 bg-amber-50 p-3 text-sm leading-6 text-amber-900">채점·분석 설명 또는 공개 내용이 바뀌었습니다. 현재 초안은 {view.analysis.total}점이며, 기존 확정본은 그대로 보존됩니다. 수정 내용을 검수한 뒤 새 확정본을 만들어주세요.</p>}
    {error && <div role="alert" className="mb-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700"><p>{error}</p><button disabled={busy || loading} onClick={() => void load(true)} className="mt-2 underline">입력한 의견을 유지하고 최신 내용 불러오기</button></div>}
    {!error && <button disabled={busy || loading} onClick={() => void load(true)} className="mb-4 text-xs text-gray-500 underline">입력한 의견을 유지하고 최신 채점 불러오기</button>}
    {message && <p role="status" className="mb-4 text-sm text-green-800">{message}</p>}
    <div role="tablist" aria-label="분석 보고서 보기" className="mb-5 flex flex-wrap gap-2">{([
      ['preview', '학부모용 미리보기'], ['details', '문항별 근거'], ['review', '의견·확정'],
    ] as [ReportTab, string][]).map(([key, text]) => <button key={key} type="button" role="tab" id={`report-tab-${key}`} aria-selected={tab === key} aria-controls={`report-panel-${key}`} onClick={() => setTab(key)} className={`rounded px-4 py-2 text-sm font-semibold ${tab === key ? 'bg-[#1c344c] text-white' : 'border border-gray-200 bg-white text-gray-700'}`}>{text}</button>)}</div>
    <section role="tabpanel" id="report-panel-preview" aria-labelledby="report-tab-preview" hidden={tab !== 'preview'}>
      <div className="mx-auto max-w-[780px] rounded border border-[#ddd9cf] bg-white p-5 text-[#1c344c] shadow-sm sm:p-8">{blocks.map(b => <div key={b.key} style={{ marginBottom: `${b.gapMm}mm` }}>{b.node}</div>)}</div>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3"><button onClick={() => setTab('review')} className="rounded bg-[#1c344c] px-4 py-2 text-sm font-semibold text-white">의견 확인·보고서 확정</button>{confirmed && latest && <Link href={`/materials/level-tests/results/${id}/report/print?version=${latest.version}&details=${includeDetails ? 1 : 0}`} className="rounded border border-[#1c344c] bg-white px-4 py-2 text-sm font-semibold text-[#1c344c]">학부모용 인쇄·PDF</Link>}</div>
    </section>
    <section role="tabpanel" id="report-panel-details" aria-labelledby="report-tab-details" hidden={tab !== 'details'}>
      <div className="overflow-x-auto rounded border border-gray-200 bg-white"><table className="w-full text-sm"><thead className="bg-slate-50 text-xs text-slate-600"><tr>{['번호', '영역', '확인한 항목', '점수', '결과'].map(t => <th key={t} className="px-3 py-3 text-left">{t}</th>)}</tr></thead><tbody>{view.analysis.items.map(q => <tr key={q.id} className="border-t border-gray-100"><td className="px-3 py-2">{q.number}</td><td className="px-3 py-2 whitespace-nowrap">{SECTION_LABELS[q.section]}</td><td className="px-3 py-2">{q.target}</td><td className="px-3 py-2 whitespace-nowrap">{q.score}/{q.max}</td><td className="px-3 py-2 text-xs">{{ correct: '정답', incorrect: '오답', partial: '부분점수', unanswered: '답안 미입력' }[q.status]}{q.manual && <span className="block text-gray-500">수동 채점</span>}</td></tr>)}</tbody></table></div>
      <p className="mt-3 text-xs leading-6 text-gray-500">각 문항의 학습 항목과 점수를 확인합니다. 미입력 문항은 학생의 미응답인지 입력 누락인지 답안지와 대조해주세요.</p>
    </section>
    <section role="tabpanel" id="report-panel-review" aria-labelledby="report-tab-review" hidden={tab !== 'review'}>
      <div className="rounded border border-gray-200 bg-white p-5 sm:p-6">
        <h2 className="mb-4 text-lg font-bold text-[#1c344c]">공개 의견과 학습 계획을 확인해주세요</h2>
        <div className="grid gap-5 md:grid-cols-2"><label className="text-sm font-semibold text-gray-700">학부모 공개 의견<span className="my-1 block text-xs font-normal text-gray-500">학부모 보고서에 표시됩니다. 직접 확인한 모습이나 지도 의견을 적어주세요.</span><textarea aria-label="학부모 공개 의견" disabled={busy} maxLength={2000} rows={6} value={publicNote} onChange={e => { setPublicNote(e.target.value); setReviewed(false); setMessage('') }} className="w-full rounded border border-gray-300 p-3 text-base font-normal leading-6" placeholder="예: 초기 수업에서는 핵심 문장을 정리하고 조건 영작을 단계적으로 연습하겠습니다." /></label>
          <label className="text-sm font-semibold text-gray-700">선생님 내부 메모<span className="my-1 block text-xs font-normal text-gray-500">기존 상담 메모와 연결됩니다. 학부모 보고서에는 포함하지 않습니다.</span><textarea aria-label="선생님 내부 메모" disabled={busy} maxLength={2000} rows={6} value={internalMemo} onChange={e => { setInternalMemo(e.target.value); setMessage('') }} className="w-full rounded border border-gray-300 p-3 text-base font-normal leading-6" placeholder="응시 태도, 추가 확인할 사항, 상담 준비 메모" /></label></div>
        <label className="mt-5 block text-sm font-semibold text-gray-700">초기 지도 계획<textarea aria-label="초기 지도 계획" disabled={busy} maxLength={3000} rows={5} value={planText} onChange={e => { setPlanText(e.target.value); setReviewed(false); setMessage('') }} className="mt-2 w-full rounded border border-gray-300 p-3 text-base font-normal leading-6" /></label>
        <button disabled={busy} onClick={() => { setPlanText(view.analysis.suggestedPlan); setReviewed(false); setMessage('최신 답안으로 계획 초안을 갱신했습니다. 공개 의견과 내부 메모는 유지했습니다.') }} className="mt-2 text-xs text-blue-700 underline">최신 답안으로 계획 초안 갱신</button>
        <label className="mt-5 flex items-start gap-2 text-sm text-gray-800"><input type="checkbox" checked={reviewed} disabled={busy} onChange={e => setReviewed(e.target.checked)} className="mt-1" /><span>분석 근거, 부분점수·미입력 항목과 공개 내용을 확인했습니다.</span></label>
        <div className="mt-4 flex flex-wrap gap-3"><button disabled={busy || !view.storageReady} onClick={() => void save('save')} className="rounded border border-gray-300 px-4 py-2 text-sm disabled:opacity-50">{busy ? '저장 중…' : '초안·메모 저장'}</button><button disabled={busy || !view.storageReady || view.needsRegrade || !reviewed || confirmed && !dirty} onClick={() => void save('confirm')} className="rounded bg-[#1c344c] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">{busy ? '저장 중…' : '보고서 확정'}</button>{dirty && <span className="self-center text-xs text-amber-800">저장하지 않은 수정 내용이 있어요.</span>}</div>
        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-gray-200 pt-4"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={includeDetails} onChange={e => setIncludeDetails(e.target.checked)} />출력에 문항별 상세 부록 포함</label>{confirmed && latest && <Link href={`/materials/level-tests/results/${id}/report/print?version=${latest.version}&details=${includeDetails ? 1 : 0}`} className="ml-auto rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white">학부모용 인쇄·PDF</Link>}</div>
        <p className="mt-2 text-xs text-gray-500">영역별 학습 내용·오답 근거·지도 방향이 기본 보고서에 포함됩니다. 상세 설명과 긴 의견은 A4에 맞춰 다음 쪽으로 이어집니다. 기존 지도 계획을 바꾸려면 위의 ‘최신 답안으로 계획 초안 갱신’을 눌러주세요.</p>
      </div>
      <div className="mt-5 rounded border border-gray-200 bg-white p-5"><h2 className="mb-3 text-base font-semibold text-[#1c344c]">확정본 이력</h2>{!view.versions.length ? <p className="text-sm text-gray-500">확정한 보고서가 아직 없습니다.</p> : <ul className="divide-y divide-gray-100">{[...view.versions].reverse().map(v => <li key={v.version} className="flex flex-wrap items-center gap-3 py-3 text-sm"><span className="font-semibold">확정본 {v.version}</span><span>{v.total}점</span><span className="text-xs text-gray-500">{new Date(v.confirmedAt).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}</span><Link href={`/materials/level-tests/results/${id}/report/print?version=${v.version}&details=${includeDetails ? 1 : 0}`} className="ml-auto text-blue-700 underline">이 확정본 보기·출력</Link></li>)}</ul>}<p className="mt-2 text-xs leading-6 text-gray-500">채점이나 공개 의견을 수정해도 이전 확정본은 덮어쓰지 않습니다. 해당 응시 결과를 삭제하면 그 결과에 속한 보고서 이력도 함께 삭제됩니다.</p></div>
    </section>
  </div></>
}
