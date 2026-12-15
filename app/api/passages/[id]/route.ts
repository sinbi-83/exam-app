import { questionRank } from '@/config/learningLevels'
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabaseServer'
import { inspectQids, qidErrors } from '@/lib/passageQid'

export async function GET(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const supabase = await createClient()
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError || !user) return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 })

  const { data, error } = await supabase
    .from('passages')
    .select('*')
    .eq('id', params.id)
    .eq('user_id', user.id)
    .single()

  if (error || !data) return NextResponse.json({ error: '해당 지문을 찾을 수 없습니다.' }, { status: 404 })
  return NextResponse.json({ data })
}

export async function PATCH(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const supabase = await createClient()
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError || !user) return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 })

  const payload = await request.json()
  const { title, level, topic, body, tagged_body, tags, questions, essays, archived } = payload

  // 문항 영구 ID(qid) 보호: 이미 qid 가 있는 지문이면, 저장 후에도 모든 문항이 qid 를 가져야 한다
  // (편집 화면 버그 등으로 qid 가 빠지면 사용이력이 끊기므로 저장을 막는다). 중복/형식 오류는 항상 막는다.
  // qid 가 하나도 없는 legacy 지문은 예전처럼 그대로 저장된다 (qid 를 여기서 몰래 채우지 않는다).
  for (const items of [questions, essays]) {
    if (items !== undefined && (!Array.isArray(items) || items.some(item => !item || (item.questionLevel !== undefined && !questionRank(item.questionLevel))))) return NextResponse.json({ error: "문항 난이도를 확인하세요." }, { status: 400 })
  }
  if (questions !== undefined || essays !== undefined) {
    const { data: stored, error: storedError } = await supabase
      .from('passages')
      .select('questions, essays')
      .eq('id', params.id)
      .eq('user_id', user.id)
      .single()
    if (storedError || !stored) return NextResponse.json({ error: '해당 지문을 찾을 수 없습니다.' }, { status: 404 })
    for (const [next, prior] of [[questions, stored.questions], [essays, stored.essays]]) {
      if (!next) continue
      const unclassified = new Set((prior ?? []).flatMap((q: { qid?: string; questionLevel?: string }, i: number)=>q.questionLevel ? [] : [q.qid ?? i]))
      if (next.some((q: { qid?: string; questionLevel?: string }, i: number) => !q.questionLevel && !unclassified.has(q.qid ?? i)))
        return NextResponse.json({error:"새 문항은 난이도를 지정해주세요."},{status:400})
    }
    const storedReport = inspectQids(stored.questions ?? [], stored.essays ?? [])
    const storedHasQid = storedReport.questionsWithQid + storedReport.essaysWithQid > 0
    const nextReport = inspectQids(questions ?? stored.questions ?? [], essays ?? stored.essays ?? [])
    const errors = qidErrors(nextReport, storedHasQid)
    if (errors.length > 0) {
      return NextResponse.json({ error: `문항 ID(qid) 검사 실패: ${errors.join(' ')}` }, { status: 400 })
    }
  }

  const update: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (title !== undefined) update.title = title
  if (level !== undefined) update.level = level
  if (topic !== undefined) update.topic = topic
  if (body !== undefined) update.body = body
  if (tagged_body !== undefined) update.tagged_body = tagged_body
  if (tags !== undefined) update.tags = tags
  if (questions !== undefined) update.questions = questions
  if (essays !== undefined) update.essays = essays
  // 보관/복원: archived 와 archived_at 은 항상 같이 바꾼다 (DB 제약과 동일한 규칙).
  if (archived !== undefined) {
    update.archived = archived
    update.archived_at = archived ? new Date().toISOString() : null
  }

  const { data, error } = await supabase
    .from('passages')
    .update(update)
    .eq('id', params.id)
    .eq('user_id', user.id)
    .select('*')
    .single()

  if (error) {
    // 그룹에 속한 지문을 개별 보관하려고 하면 DB 제약(passages_group_archived_check)이 막아준다.
    if (error.message.includes('passages_group_archived_check')) {
      return NextResponse.json(
        { error: '그룹에 속한 지문은 개별적으로 보관할 수 없습니다. 세트(그룹) 단위로 보관해주세요.' },
        { status: 400 },
      )
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ data })
}

export async function DELETE(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const supabase = await createClient()
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError || !user) return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 })

  const { error } = await supabase
    .from('passages')
    .delete()
    .eq('id', params.id)
    .eq('user_id', user.id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
