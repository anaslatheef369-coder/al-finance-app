import { NextResponse } from 'next/server'
import { createInsForgeServerClient } from '@/lib/insforge'
import { cookies } from 'next/headers'

export async function GET() {
  try {
    const cookieStore = await cookies()
    const accessToken = cookieStore.get('insforge_access_token')?.value
    if (!accessToken) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    const insforge = createInsForgeServerClient(accessToken)

    // Use getCurrentUser() which works in server mode with edgeFunctionToken
    const { data, error } = await insforge.auth.getCurrentUser()
    if (error || !data?.user) return NextResponse.json({ error: 'Invalid session' }, { status: 401 })

    const user = data.user

    // Fetch profile for currency and name
    const { data: profile } = await insforge.database
      .from('user_profiles')
      .select('name, currency')
      .eq('id', user.id)
      .maybeSingle()

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: profile?.name || user.email,
        currency: profile?.currency || 'USD'
      }
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
