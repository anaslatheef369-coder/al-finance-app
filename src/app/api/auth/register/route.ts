import { NextRequest, NextResponse } from 'next/server'
import { createInsForgeServerClient } from '@/lib/insforge'
import { cookies } from 'next/headers'

export async function POST(req: NextRequest) {
  try {
    const { email, password, name, currency } = await req.json()
    if (!email || !password || !name) {
      return NextResponse.json({ error: 'Name, email and password are required' }, { status: 400 })
    }

    const insforge = createInsForgeServerClient()
    const { data, error } = await insforge.auth.signUp({ email, password, name })

    if (error || !data || !data.user) {
      return NextResponse.json({ error: error?.message || 'Registration failed' }, { status: 400 })
    }

    // If email verification is required, pass back the flag
    if (data?.requireEmailVerification) {
      // Store currency temporarily in a cookie for the profile setup after verification
      const cookieStore = await cookies()
      cookieStore.set('pending_currency', currency || 'USD', { httpOnly: true, path: '/', maxAge: 600 })
      return NextResponse.json({ requireEmailVerification: true, email })
    }

    // If no verification needed, set auth cookies and create profile
    if (data?.accessToken) {
      const cookieStore = await cookies()
      cookieStore.set('insforge_access_token', data.accessToken, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 15 })
      if (data.refreshToken) cookieStore.set('insforge_refresh_token', data.refreshToken, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7 })

      // Create user profile
      const authedClient = createInsForgeServerClient(data.accessToken)
      await authedClient.database.from('user_profiles').insert([{ id: data.user.id, name, currency: currency || 'USD' }])

      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: 'Unexpected registration response' }, { status: 500 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Server error' }, { status: 500 })
  }
}
