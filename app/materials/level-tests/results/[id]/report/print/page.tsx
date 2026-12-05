'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams, useSearchParams } from 'next/navigation'
import A4SheetPrint from '@/components/A4SheetPrint'
import { buildParentReportBlocks, type ReportBrand } from '@/components/levelTest/ParentReportDocument'
import { copyrightNotice } from '@/config/copyright'
import type { LevelTestReportSnapshot } from '@/types/levelTestReport'

export default function ParentReportPrintPage() {
  const { id } = useParams<{ id: string }>(), search = useSearchParams()
  const version = search.get('version') || 'latest', details = search.get('details') === '1'
  const [snapshot, setSnapshot] = useState<LevelTestReportSnapshot | null>(null)
  const [brand, setBrand] = useState<ReportBrand>({ academy_name: null, logo_url: null })
  const [error, setError] = useState(''), [loading, setLoading] = useState(true)
  useEffect(() => {
    let alive = true
    setLoading(true); setError(''); setSnapshot(null)
    Promise.all([fetch(`/api/level-tests/results/${id}/report?version=${encodeURIComponent(version)}`).then(async r => { const j = await r.json(); if (!r.ok) throw new Error(j.error || '보고서를 불러오지 못했습니다.'); return j.data }), fetch('/api/settings/academy').then(r => r.json()).catch(() => ({}))])
      .then(([data, b]) => { if (!alive) return; setSnapshot(data); if (b.data) setBrand(b.data) })
      .catch(e => { if (alive) setError(e.message) }).finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [id, version])
  const blocks = useMemo(() => snapshot ? buildParentReportBlocks(snapshot, brand, details) : [], [snapshot, brand, details])
  if (loading) return <p className="py-20 text-center text-sm text-gray-400">확정한 보고서를 불러오는 중…</p>
  if (!snapshot || error) return <div className="py-16 text-center"><p className="mb-4 text-sm text-red-600">{error || '확정한 보고서가 없습니다.'}</p><Link href={`/materials/level-tests/results/${id}/report`} className="text-sm text-blue-700 underline">분석 보고서 검수로 돌아가기</Link></div>
  return <A4SheetPrint blocks={blocks} fileName={`${snapshot.analysis.studentName} 영역별 분석 확정본${snapshot.version}`} footerText={copyrightNotice('report')} padTopMm={15} controls={<Link href={`/materials/level-tests/results/${id}/report`} className="text-sm text-gray-600 hover:underline">← 보고서 검수·확정본 이력</Link>} />
}
