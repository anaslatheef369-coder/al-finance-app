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
    const accessToken = (data as any).session?.access_token || data.accessToken
    const refreshToken = (data as any).session?.refresh_token || data.refreshToken

    if (accessToken) cookieStore.set('insforge_access_token', accessToken, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 15 })
    if (refreshToken) cookieStore.set('insforge_refresh_token', refreshToken, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7 })

    // Create profile if needed
    const pendingCurrency = cookieStore.get('pending_currency')?.value || 'USD'
    const pendingName = cookieStore.get('pending_name')?.value || data.user.profile?.name || 'User'
    const authedClient = createInsForgeServerClient(accessToken)
    const { data: existingProfile } = await authedClient.database.from('user_profiles').select('id').eq('id', data.user.id).maybeSingle()
    if (!existingProfile) {
      await authedClient.database.from('user_profiles').insert([{ id: data.user.id, name: pendingName, currency: pendingCurrency }])
    }
    cookieStore.delete('pending_currency')
    cookieStore.delete('pending_name')

    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Server error' }, { status: 500 })
  }
}
