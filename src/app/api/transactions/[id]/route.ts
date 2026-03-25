import { NextRequest, NextResponse } from 'next/server'
import { createInsForgeServerClient } from '@/lib/insforge'
import { cookies } from 'next/headers'

async function getAuthedClient() {
  const cookieStore = await cookies()
  const token = cookieStore.get('insforge_access_token')?.value
  if (!token) return null
  return createInsForgeServerClient(token)
}

async function getUserId(client: ReturnType<typeof createInsForgeServerClient>): Promise<string | null> {
  const { data } = await client.auth.getCurrentUser()
  return data?.user?.id ?? null
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const client = await getAuthedClient()
  if (!client) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const userId = await getUserId(client)
  if (!userId) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const body = await req.json()
  const { type, amount, category, date, description } = body

  const { data, error } = await client.database
    .from('transactions')
    .update({ type, amount: parseFloat(amount), category, date, description: description || null })
    .eq('id', id)
    .eq('user_id', userId)
    .select()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!data || data.length === 0) return NextResponse.json({ error: 'Transaction not found' }, { status: 404 })
  return NextResponse.json({ transaction: data[0] })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const client = await getAuthedClient()
  if (!client) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const userId = await getUserId(client)
  if (!userId) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const { error } = await client.database
    .from('transactions')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
