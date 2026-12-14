import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabaseServer'
import { findLevelTestById } from '@/lib/levelTest'
import { levelTestReportView, publicLevelTestReportSnapshot, readLevelTestReportStore, storeLevelTestReport } from '@/lib/levelTestParentReport'
import type { LevelTestResultRow } from '@/types/levelTest'

async function ownedResult(id: string) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return { response: NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 }) }
  const { data, error } = await supabase.from('level_test_results').select('*').eq('id', id).eq('user_id', user.id).maybeSingle()
  if (error) return { response: NextResponse.json({ error: '결과를 불러오지 못했습니다.' }, { status: 500 }) }
  if (!data) return { response: NextResponse.json({ error: '결과를 찾을 수 없습니다.' }, { status: 404 }) }
  const row = data as LevelTestResultRow
  const test = findLevelTestById(row.test_id)
  if (!test) return { response: NextResponse.json({ error: '시험지를 찾을 수 없습니다.' }, { status: 400 }) }
  return { supabase, user, row, test }
}

export async function GET(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const result = await ownedResult(params.id)
  if ('response' in result) return result.response
  const { row, test } = result
  try {
    const version = request.nextUrl.searchParams.get('version')
    if (version !== null) {
      if (version !== 'latest' && !/^[1-9]\d*$/.test(version)) return NextResponse.json({ error: '보고서 번호가 올바르지 않습니다.' }, { status: 400 })
      const store = readLevelTestReportStore(row.analysis_report)
      const selected = version === 'latest' ? store?.versions.at(-1) : store?.versions.find(v => v.version === Number(version))
      if (!selected) return NextResponse.json({ error: '아직 해당 확정본이 없습니다. 분석과 의견을 확인한 뒤 보고서를 확정해주세요.' }, { status: 404 })
      return NextResponse.json({ data: publicLevelTestReportSnapshot(selected) })
    }
    return NextResponse.json({ data: levelTestReportView(test, row) })
  } catch {
    return NextResponse.json({ error: '기존 보고서 이력을 확인해야 합니다. 담당자에게 알려주세요.' }, { status: 500 })
  }
}

export async function POST(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const result = await ownedResult(params.id)
  if ('response' in result) return result.response
  const { supabase, user, row, test } = result
  if (!('analysis_report' in row)) return NextResponse.json({ error: '보고서 저장 준비가 아직 끝나지 않았습니다. 담당자에게 알려주세요.' }, { status: 503 })
  let body: Record<string, unknown>
  try { body = await request.json() } catch { return NextResponse.json({ error: '저장 내용을 다시 확인해주세요.' }, { status: 400 }) }
  if (!body || typeof body !== 'object' || Array.isArray(body) || !['save', 'confirm'].includes(String(body.action)) ||
    typeof body.expectedUpdatedAt !== 'string' || typeof body.expectedSourceKey !== 'string') {
    return NextResponse.json({ error: '저장 내용을 다시 확인해주세요.' }, { status: 400 })
  }
  const limits = { publicNote: 2000, internalMemo: 2000, planText: 3000 }
  for (const [key, limit] of Object.entries(limits)) {
    if (typeof body[key] !== 'string' || (body[key] as string).length > limit) return NextResponse.json({ error: '의견과 계획의 길이를 확인해주세요.' }, { status: 400 })
  }
  if (body.action === 'confirm' && body.reviewed !== true) return NextResponse.json({ error: '분석 근거와 공개 의견을 확인한 뒤 확정해주세요.' }, { status: 400 })
  try {
    const current = levelTestReportView(test, row)
    if (body.action === 'confirm' && current.needsRegrade) return NextResponse.json({ error: '기존 저장 점수와 현재 시험지 분석이 다릅니다. 사용한 시험지와 채점을 대조하고 현재 채점으로 다시 저장한 뒤 확정해주세요.' }, { status: 409 })
    if (body.expectedUpdatedAt !== row.updated_at || body.expectedSourceKey !== current.sourceKey) {
      return NextResponse.json({ error: '채점이나 의견이 다른 화면에서 변경되었습니다. 최신 내용을 다시 불러온 뒤 확인해주세요.' }, { status: 409 })
    }
    const savedAt = new Date(Math.max(Date.now(), new Date(row.updated_at).getTime() + 1)).toISOString()
    const values = { publicNote: (body.publicNote as string).trim(), internalMemo: (body.internalMemo as string).trim(), planText: (body.planText as string).trim() }
    const store = storeLevelTestReport(test, row, values, body.action === 'confirm', savedAt)
    const { data, error } = await supabase.from('level_test_results')
      .update({ analysis_report: store, memo: values.internalMemo || null, updated_at: savedAt })
      .eq('id', params.id).eq('user_id', user.id).eq('updated_at', row.updated_at).select('*').maybeSingle()
    if (error) return NextResponse.json({ error: '보고서를 저장하지 못했습니다. 다시 시도해주세요.' }, { status: 500 })
    if (!data) return NextResponse.json({ error: '다른 화면에서 결과가 변경되었습니다. 최신 내용을 다시 불러와주세요.' }, { status: 409 })
    return NextResponse.json({ data: levelTestReportView(test, data as LevelTestResultRow) })
  } catch {
    return NextResponse.json({ error: '기존 보고서 이력을 확인해야 합니다. 담당자에게 알려주세요.' }, { status: 500 })
  }
}
