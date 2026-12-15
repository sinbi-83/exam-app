import { createClient } from '@/lib/supabaseServer'
import { areas, levels, scopes } from '@/config/learningLevels'
import { NextResponse } from 'next/server'

type Context = { params: Promise<{id:string}> }
const fail = (status:number, error:string) => NextResponse.json({error},{status})
async function history(request:Request, context:Context){
  const db=await createClient()
  const {data:{user},error}=await db.auth.getUser()
  if(error || !user) return fail(401,'로그인이 필요합니다.')
  const {id}=await context.params
  const student=await db.from('students').select('id,grade').eq('id',id).eq('user_id',user.id).maybeSingle()
  if(student.error || !student.data) return fail(404,'학생을 확인할 수 없습니다.')
  const columns='id,grade,area,material_level,scope,observation,created_at'
  const table=db.from('student_growth')
  if(request.method==='POST'){
    const b=await request.json().catch(()=>null)
    if(!b || !areas.includes(b.area) || !levels.includes(b.material_level) || !scopes.includes(b.scope)
       || typeof b.observation!=='string' || !b.observation.trim() || b.observation.trim().length>300)
       return fail(400,'영역과 수준, 범위, 관찰 내용을 확인하세요.')
    const saved=await table.insert({user_id:user.id,student_id:id,grade:student.data.grade,
      area:b.area,material_level:b.material_level,scope:b.scope,observation:b.observation.trim()}).select(columns).single()
    if(saved.error || !saved.data) return fail(503,'저장되지 않았습니다. 입력한 내용을 유지합니다.')
    return NextResponse.json({data:saved.data})
  }
  const result=await table.select(columns).eq('user_id',user.id).eq('student_id',id).order('created_at',{ascending:false}).limit(100)
  if(result.error?.code==='PGRST205' || result.error?.code==='42P01')
    return NextResponse.json({available:false})
  if(result.error) return fail(503,'성장 기록 저장소를 이용할 수 없습니다.')
  return NextResponse.json({data:result.data})
}
export const POST=history
export const GET=history
