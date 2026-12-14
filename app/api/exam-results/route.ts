import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabaseServer'
import {kstDateString} from '@/lib/dashboard'

// GET: 로그인한 선생님이 등록한 성적 목록 가져오기 (최신순)
export async function GET() {
  const supabase = await createClient()

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 })
  }

  const { data, error } = await supabase
    .from('exam_results')
    .select('id, student_id, exam_title, score, max_score, exam_date, exam_id, created_at, students(name)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data })
}

// POST: 새 성적 등록
export async function POST(request: NextRequest) {
  const supabase = await createClient()

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 })
  }

  const body = await request.json()
  const { student_id, exam_title, score, max_score, exam_date, exam_id } = body

  if (!student_id || !exam_title || score === undefined) {
    return NextResponse.json({ error: '필수 항목이 누락되었습니다.' }, { status: 400 })
  }

  const max=Number(max_score??100),value=Number(score)
  if(!Number.isFinite(max)||max<=0||!Number.isFinite(value)||value<0||value>max)return NextResponse.json({error:'점수와 총점을 확인해주세요.'},{status:400})
  const student=await supabase.from('students').select('id').eq('id',student_id).eq('user_id',user.id).maybeSingle()
  if(student.error||!student.data)return NextResponse.json({error:'학생을 확인할 수 없습니다.'},{status:403})
  if(exam_id){const exam=await supabase.from('exams').select('id').eq('id',exam_id).eq('user_id',user.id).maybeSingle();if(exam.error||!exam.data)return NextResponse.json({error:'시험을 확인할 수 없습니다.'},{status:403})}

  const { data, error } = await supabase
    .from('exam_results')
    .insert({
      user_id: user.id,
      student_id,
      exam_title,
      score:value,
      max_score:max,
      exam_date: exam_date || kstDateString(new Date()),
      exam_id: exam_id || null,
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data })
}
