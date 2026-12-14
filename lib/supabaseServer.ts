import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import {isIsolatedPreview} from './previewIsolation'

export async function createClient() {
  if(isIsolatedPreview())throw new Error('검토용 미리보기의 운영 자료 접근이 차단되었습니다.')
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // 서버 컴포넌트에서 호출될 때는 무시해도 되는 오류입니다
          }
        },
      },
    }
  )
}
