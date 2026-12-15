'use client'

import type { PrintBlock } from '@/components/A4SheetPrint'
import { SECTION_LABELS } from '@/lib/levelTest'
import type { LevelTestReportSnapshot } from '@/types/levelTestReport'

export interface ReportBrand { academy_name: string | null; logo_url: string | null }

// 한 문단이 A4 한 쪽보다 길어도 블록 사이에서 안전하게 이어지도록 나눈다.
function printParagraphs(text: string): string[] {
  return text.split('\n').flatMap(line => {
    const chunks: string[] = []
    let rest = line.trim()
    while (rest.length > 280) {
      const space = rest.lastIndexOf(' ', 280)
      const end = space > 160 ? space : 280
      chunks.push(rest.slice(0, end)); rest = rest.slice(end).trim()
    }
    if (rest) chunks.push(rest)
    return chunks
  })
}

function dateText(value: string) {
  return new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(value))
}

export function buildParentReportBlocks(snapshot: LevelTestReportSnapshot, brand: ReportBrand, includeDetails: boolean, preview = false): PrintBlock[] {
  const a = snapshot.analysis, academy = brand.academy_name || '보스턴S영어'
  const blocks: PrintBlock[] = []
  const title = (text: string) => <p className="mb-1.5 text-[13px] font-bold text-[#1c344c]">{text}</p>
  blocks.push({ key: 'head', gapMm: 3.5, keepWithNext: true, node: <div className="flex flex-wrap items-center gap-3 border-b-2 border-[#1c344c] pb-3 text-[#1c344c]">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={brand.logo_url || '/brand/logo.png'} alt={academy} className="h-14 w-20 shrink-0 object-contain" />
    <div className="min-w-0"><p className="text-[10px] tracking-wider text-[#8b6b32]">{academy} · LEARNING REPORT</p><h1 className="mt-1 text-xl font-bold">레벨테스트 영역별 분석</h1><p className="mt-1 text-[11px] text-slate-500">현재의 강점에서 다음 배움으로</p></div>
    <span className="ml-auto self-start whitespace-nowrap border border-amber-300 px-2 py-0.5 text-[10px] text-amber-800">{preview ? '검수용 초안' : `확정본 ${snapshot.version}`}</span>
  </div> })
  blocks.push({ key: 'info', gapMm: 3, keepWithNext: true, node: <div className="flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-slate-600"><span><b>학생</b> {a.studentName}</span><span><b>시험</b> {a.testTitle}</span><span><b>응시일</b> {dateText(a.takenAt)}</span>{a.testRevision && <span><b>개정</b> {a.testRevision}</span>}</div> })
  blocks.push({ key: 'score', gapMm: 3.5, node: <div className="flex items-center gap-5 border-y border-[#ded9cf] py-3 text-[#1c344c]"><div className="shrink-0"><p className="text-[10px] text-slate-500">이번 시험 총점</p><p className="text-4xl font-bold">{a.total}<span className="text-sm font-normal text-slate-500"> / {a.max}</span></p></div><p className="text-[12px] leading-6">{a.summary}</p></div> })
  if (a.placement) blocks.push({key:'placement',gapMm:3.5,node:<section className="border-l-4 border-[#bb984e] bg-[#faf8f3] px-4 py-3 text-[#1c344c]">
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1"><b className="text-xs">추천 수업 수준</b><strong className="text-lg">{a.placement.level}</strong></div>
    <p className="text-[12px] leading-5">{a.placement.evidence}</p>
    <p className="mt-1 text-[11px] leading-5 text-slate-600">{a.placement.criteria}</p>
  </section>})
  blocks.push({ key: 'sections', gapMm: 3.5, node: <div>{title('영역별 결과 · 이번 시험 득점률')}<div className="space-y-2">{a.sections.map(s => <div key={s.section} className="flex items-center gap-3 text-[12px]"><span className="w-12 shrink-0 font-semibold text-[#1c344c]">{SECTION_LABELS[s.section]}</span><div role="progressbar" aria-label={`${SECTION_LABELS[s.section]} 득점률`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={s.percent} className="h-2 flex-1 overflow-hidden rounded-sm bg-slate-100"><div className="h-full bg-[#23425e]" style={{ width: `${s.percent}%` }} /></div><span className="w-28 shrink-0 text-right text-slate-700">{s.score}/{s.max}점 · <b>{s.percent}%</b></span></div>)}</div><p className="mt-2 text-[10px] text-slate-500">서술형은 단어·형태 쓰기와 문장 영작을 함께 포함할 수 있습니다. 부분점수와 답안 미입력을 구분해 확인합니다.</p></div> })
  if (!a.sectionDetails?.length) blocks.push({ key: 'evidence', gapMm: 3.5, node: <div className="grid grid-cols-2 gap-5 text-[12px] leading-6">
    <div className="border-t-2 border-[#bb984e] pt-2">{title('확인된 강점')}{a.strengths.map((e, i) => <div key={i} className="mb-1"><p>{e.text}</p>{e.numbers.length > 0 && <p className="text-[10px] text-slate-500">근거: {e.numbers.join('·')}번</p>}</div>)}</div>
    <div className="border-t-2 border-[#bb984e] pt-2">{title('보완·추가 확인')}{a.priorities.map((e, i) => <div key={i} className="mb-1"><p>{e.text}</p>{e.numbers.length > 0 && <p className="text-[10px] text-slate-500">확인: {e.numbers.join('·')}번</p>}</div>)}</div>
  </div> })
  if (a.sectionDetails?.length) {
    blocks.push({ key: 'area-details-head', gapMm: 2, keepWithNext: true, node: <h2 className="border-b border-[#bb984e] pb-2 text-[15px] font-bold text-[#1c344c]">영역별 상세 설명</h2> })
    for (const detail of a.sectionDetails) {
      const score = a.sections.find(s => s.section === detail.section)
      blocks.push({ key: `area-${detail.section}-title`, gapMm: 1.5, keepWithNext: true, node: <h3 className="border-l-[3px] border-[#bb984e] pl-2 text-[13px] font-bold text-[#1c344c]">{SECTION_LABELS[detail.section]} · {score?.score}/{score?.max}점</h3> })
      blocks.push({ key: `area-${detail.section}-overview`, gapMm: 2, keepWithNext: true, node: <p className="text-[12px] leading-6 text-slate-600">{detail.overview}</p> })
      for (const [i, evidence] of [...detail.strengths, ...detail.needs].entries()) {
        const paragraphs = printParagraphs(evidence.text)
        for (const [chunk, text] of paragraphs.entries()) blocks.push({ key: `area-${detail.section}-${i}-${chunk}`, gapMm: 2,
          keepWithNext: i === detail.strengths.length + detail.needs.length - 1 && chunk === paragraphs.length - 1 && detail.nextSteps.length > 0,
          node: <div className="text-[12px] leading-6 text-[#1c344c]"><p className="[overflow-wrap:anywhere]">{text}</p>{chunk === 0 && evidence.numbers.length > 0 && <p className="text-[10px] text-slate-500">근거: {evidence.numbers.join('·')}번</p>}</div> })
      }
      for (const [i, step] of detail.nextSteps.entries()) for (const [chunk, text] of printParagraphs(step).entries()) blocks.push({ key: `area-${detail.section}-step-${i}-${chunk}`, gapMm: 2.5, node: <p className="border-l-2 border-slate-200 pl-2 text-[12px] leading-6 text-slate-700">{chunk === 0 ? '지도 방향: ' : ''}{text}</p> })
    }
  }
  blocks.push({ key: 'plan-head', gapMm: 1, keepWithNext: true, node: title('초기 지도 계획') })
  const planLines = printParagraphs(snapshot.planText)
  for (const [i, text] of planLines.entries()) blocks.push({ key: `plan-${i}`, gapMm: 1.5, node: <p className="whitespace-pre-wrap break-words text-[12px] leading-6">{text}</p> })
  if (snapshot.publicNote.trim()) {
    blocks.push({ key: 'opinion-head', gapMm: 1, keepWithNext: true, node: title('선생님 의견') })
    // 긴 의견은 문단 단위로 나누어 A4 경계에서 글자가 잘리지 않게 한다.
    for (const [i, line] of printParagraphs(snapshot.publicNote).entries()) blocks.push({ key: `opinion-${i}`, gapMm: 1.5, node: <p className="border-l-[3px] border-[#bb984e] bg-[#f7f5ef] px-3 py-2 text-[12px] leading-6 [overflow-wrap:anywhere]">{line}</p> })
  }
  blocks.push({ key: 'confirmation', gapMm: 0, node: <div className="mt-2 flex justify-between gap-4 border-t border-slate-200 pt-2 text-[10px] text-slate-500"><span>이번 답안에 근거한 학습 출발점 안내</span><span>{preview ? '선생님 검수 후 확정' : `${dateText(snapshot.confirmedAt)} · 확정본 ${snapshot.version}`} · {academy}</span></div> })
  if (includeDetails) {
    blocks.push({ key: 'details-head', gapMm: 3, breakBefore: true, keepWithNext: true, node: <div className="border-b-2 border-[#1c344c] pb-3 text-[#1c344c]"><p className="text-[10px] text-[#8b6b32]">{academy} · EVIDENCE</p><h2 className="mt-1 text-xl font-bold">문항별 분석 상세</h2><p className="mt-1 text-[11px]">{a.studentName} · {a.testTitle} · {dateText(a.takenAt)}</p></div> })
    const counts = { correct: a.items.filter(q => q.status === 'correct').length, partial: a.items.filter(q => q.status === 'partial').length, incorrect: a.items.filter(q => q.status === 'incorrect').length, unanswered: a.items.filter(q => q.status === 'unanswered').length }
    blocks.push({ key: 'details-count', gapMm: 2, keepWithNext: true, node: <p className="text-[11px] text-slate-500">{a.items.length}문항 · 정답 {counts.correct} · 오답 {counts.incorrect} · 부분점수 {counts.partial} · 답안 미입력 {counts.unanswered} · {a.total}/{a.max}점</p> })
    const columns = 'grid grid-cols-[28px_48px_1fr_42px_90px] gap-2 px-2'
    blocks.push({ key: 'details-columns', gapMm: 0, keepWithNext: true, node: <div className={`${columns} bg-slate-100 py-1.5 text-[11px] font-semibold text-slate-700`}><span>번호</span><span>영역</span><span>확인한 항목</span><span>점수</span><span>결과</span></div> })
    for (const item of a.items) {
      const label = { correct: '정답', partial: '부분점수', incorrect: '오답', unanswered: '미입력' }[item.status]
      blocks.push({ key: `detail-${item.id}`, gapMm: 0, node: <div className={`${columns} border-b border-slate-200 py-1 text-[11px] leading-5 text-slate-700`}><span>{item.number}</span><span>{SECTION_LABELS[item.section]}</span><span>{item.target}</span><span>{item.score}/{item.max}</span><span className={item.status === 'incorrect' ? 'font-semibold text-red-700' : item.status === 'partial' ? 'font-semibold text-amber-800' : ''}>{label}{item.manual ? ' · 수동' : ''}</span></div> })
    }
    blocks.push({ key: 'details-note', gapMm: 0, node: <p className="mt-3 text-[10px] leading-5 text-slate-500">미입력 문항은 학생의 미응답인지 입력 누락인지 선생님이 확인합니다. 내부 메모와 원본 답안은 이 부록에 포함하지 않습니다.</p> })
  }
  return blocks
}
