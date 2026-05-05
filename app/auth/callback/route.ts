// app/auth/callback/route.ts
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')

  if (code) {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.exchangeCodeForSession(code)
    if (user) {
      const { data: profile } = await supabase
        .from('profiles').select('role').eq('id', user.id).single()
      return NextResponse.redirect(`${origin}/dashboard/${profile?.role ?? 'renter'}`)
    }
  }
  return NextResponse.redirect(`${origin}/auth/login`)
}
