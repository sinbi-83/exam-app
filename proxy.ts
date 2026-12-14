import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import {isIsolatedPreview} from './lib/previewIsolation'

export async function proxy(request: NextRequest) {
  const path=request.nextUrl.pathname
  if(isIsolatedPreview()){
    if(path.startsWith('/api/')){
      if(path==='/api/guide-preferences')return NextResponse.next()
      if(request.method==='GET'&&path==='/api/settings/academy')return NextResponse.json({data:{academy_name:'보스턴S영어',logo_url:null,signature_url:null}})
      if(request.method==='GET'&&path==='/api/schedule/upcoming')return NextResponse.json({data:[]})
      return NextResponse.json({error:'검토용 미리보기에서는 운영 자료에 접근하거나 저장하지 않습니다. 가상 수업 체험을 이용해주세요.'},{status:403})
    }
    if(['/preview','/guide','/materials/activity-cards','/create/condition-training','/settings/feature-guide'].includes(path))return NextResponse.next()
    const url=request.nextUrl.clone();url.pathname='/preview';url.search='';return NextResponse.redirect(url)
  }
  if(path.startsWith('/api/'))return NextResponse.next()
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const isLoginPage = request.nextUrl.pathname.startsWith('/login')
  // 학부모 링크(/parent/[id])는 로그인 없이 PIN으로 접근하는 공개 페이지
  const isPublicPage = isLoginPage || request.nextUrl.pathname.startsWith('/parent/')

  if (!user && !isPublicPage) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    // 로그인 뒤 원래 가려던 곳으로 돌아가도록 주소를 넘긴다 (검사는 로그인 화면의 safeNextPath)
    url.search = ''
    const { pathname, search } = request.nextUrl
    if (pathname !== '/') url.searchParams.set('next', pathname + search)
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
