import { NextRequest, NextResponse } from 'next/server'
import { createInsForgeServerClient } from '@/lib/insforge'
import { cookies } from 'next/headers'

export async function POST(req: NextRequest) {
  try {
    const { email, otp } = await req.json()
    if (!email || !otp) return NextResponse.json({ error: 'Email and OTP required' }, { status: 400 })

    const insforge = createInsForgeServerClient()
    const { data, error } = await insforge.auth.verifyEmail({ email, otp })

    if (error || !data || !data.user) {
      return NextResponse.json({ error: error?.message || 'Verification failed' }, { status: 400 })
    }

    const cookieStore = await cookies()
    cookieStore.set('insforge_access_token', data.accessToken, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 15 })
    if (data.refreshToken) cookieStore.set('insforge_refresh_token', data.refreshToken, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7 })

    // Create profile if needed
    const pendingCurrency = cookieStore.get('pending_currency')?.value || 'USD'
    const authedClient = createInsForgeServerClient(data.accessToken)
    const { data: existingProfile } = await authedClient.database.from('user_profiles').select('id').eq('id', data.user.id).maybeSingle()
    if (!existingProfile) {
      await authedClient.database.from('user_profiles').insert([{ id: data.user.id, name: data.user.profile?.name || '', currency: pendingCurrency }])
    }
    cookieStore.delete('pending_currency')

    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Server error' }, { status: 500 })
  }
}
