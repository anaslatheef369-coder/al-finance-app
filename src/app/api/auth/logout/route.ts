import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'

export async function POST() {
  const cookieStore = await cookies()
  cookieStore.delete({ name: 'insforge_access_token', path: '/', sameSite: 'lax' })
  cookieStore.delete({ name: 'insforge_refresh_token', path: '/', sameSite: 'lax' })
  return NextResponse.json({ success: true })
}
