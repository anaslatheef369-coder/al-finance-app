import { NextRequest, NextResponse } from 'next/server'
import { createInsForgeServerClient } from '@/lib/insforge'
import { cookies } from 'next/headers'

export async function POST(req: NextRequest) {
  try {
    const cookieStore = await cookies()
    cookieStore.delete('insforge_access_token')
    cookieStore.delete('insforge_refresh_token')
    cookieStore.delete('pending_currency')

    const { email, password, name, currency } = await req.json()
    if (!email || !password || !name) {
      return NextResponse.json({ error: 'Name, email and password are required' }, { status: 400 })
    }

    const insforge = createInsForgeServerClient()
    const { data, error } = await insforge.auth.signUp({ email, password, name })

    if (error || !data) {
      // If user already exists, try to resend verification so they can complete the OTP step
      const alreadyExists = error?.message?.toLowerCase().includes('already exists') ||
        error?.message?.includes('409') ||
        (error as any)?.statusCode === 409
      if (alreadyExists) {
        try {
          await insforge.auth.resendVerificationEmail({ email })
          cookieStore.set('pending_currency', currency || 'USD', { httpOnly: true, path: '/', maxAge: 600 })
          cookieStore.set('pending_name', name || '', { httpOnly: true, path: '/', maxAge: 600 })
          return NextResponse.json({ requireEmailVerification: true, email, resent: true })
        } catch {
          // If resend also fails (e.g. user is already verified), show sign in prompt
          return NextResponse.json({ error: 'An account with this email already exists. Please sign in.' }, { status: 400 })
        }
      }
      if (error?.message?.includes('Signups not allowed')) return NextResponse.json({ error: 'Registrations are currently disabled' }, { status: 400 })
      return NextResponse.json({ error: error?.message || 'Registration failed' }, { status: 400 })
    }
    if ((data.user as any)?.identities && (data.user as any).identities.length === 0) {
      // Supabase-style: user exists but unverified — resend OTP
      try {
        await insforge.auth.resendVerificationEmail({ email })
        cookieStore.set('pending_currency', currency || 'USD', { httpOnly: true, path: '/', maxAge: 600 })
        cookieStore.set('pending_name', name || '', { httpOnly: true, path: '/', maxAge: 600 })
        return NextResponse.json({ requireEmailVerification: true, email, resent: true })
      } catch {
        return NextResponse.json({ error: 'An account with this email already exists. Please sign in.' }, { status: 400 })
      }
    }

    // If email verification is required, pass back the flag
    if (data?.requireEmailVerification) {
      // Store currency and name temporarily for the profile setup after verification
      cookieStore.set('pending_currency', currency || 'USD', { httpOnly: true, path: '/', maxAge: 600 })
      cookieStore.set('pending_name', name || '', { httpOnly: true, path: '/', maxAge: 600 })
      return NextResponse.json({ requireEmailVerification: true, email })
    }

    const accessToken = (data as any).session?.access_token || data.accessToken;
    const refreshToken = (data as any).session?.refresh_token || data.refreshToken;

    // If no verification needed, set auth cookies and create profile
    if (accessToken) {
      cookieStore.set('insforge_access_token', accessToken, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 15 })
      if (refreshToken) cookieStore.set('insforge_refresh_token', refreshToken, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7 })

      // Create user profile
      const authedClient = createInsForgeServerClient(accessToken)
      await authedClient.database.from('user_profiles').insert([{ id: data.user!.id, name, currency: currency || 'USD' }])

      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: 'Unexpected registration response' }, { status: 500 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Server error' }, { status: 500 })
  }
}
