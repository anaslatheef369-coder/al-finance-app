import { NextRequest, NextResponse } from 'next/server'
import { createInsForgeServerClient } from '@/lib/insforge'
import { cookies } from 'next/headers'

export async function POST(req: NextRequest) {
  try {
    const cookieStore = await cookies()
    cookieStore.delete('insforge_access_token')
    cookieStore.delete('insforge_refresh_token')

    const { email, password } = await req.json()
    if (!email || !password) return NextResponse.json({ error: 'Email and password required' }, { status: 400 })

    const insforge = createInsForgeServerClient()
    const { data, error } = await insforge.auth.signInWithPassword({ email, password })

    if (error || !data) {
      if (error?.statusCode === 403) return NextResponse.json({ error: 'Please verify your email first.' }, { status: 403 })
      return NextResponse.json({ error: error?.message || 'Invalid credentials' }, { status: 401 })
    }

    const accessToken = (data as any).session?.access_token || data.accessToken
    const refreshToken = (data as any).session?.refresh_token || data.refreshToken

    if (accessToken) cookieStore.set('insforge_access_token', accessToken, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 15 })
    if (refreshToken) cookieStore.set('insforge_refresh_token', refreshToken, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7 })

    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Server error' }, { status: 500 })
  }
}
