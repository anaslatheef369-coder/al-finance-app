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

export async function GET() {
  const client = await getAuthedClient()
  if (!client) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const userId = await getUserId(client)
  if (!userId) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const { data, error } = await client.database
    .from('transactions')
    .select('*')
    .eq('user_id', userId)
    .order('date', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ transactions: data })
}

export async function POST(req: NextRequest) {
  const client = await getAuthedClient()
  if (!client) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const userId = await getUserId(client)
  if (!userId) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  try {
    const formData = await req.formData()
    const type = formData.get('type') as string
    const amount = parseFloat(formData.get('amount') as string)
    const category = formData.get('category') as string
    const date = formData.get('date') as string
    const description = formData.get('description') as string | null

    if (!type || isNaN(amount) || !category || !date) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    let receiptUrl: string | null = null
    const file = formData.get('receipt') as File | null
    if (file && file.size > 0) {
      const key = `${userId}/${Date.now()}-${file.name}`
      const buffer = await file.arrayBuffer()
      const blob = new Blob([buffer], { type: file.type })
      const { data: uploadData, error: uploadError } = await client.storage
        .from('receipts')
        .upload(key, blob)
      if (!uploadError && uploadData) {
        receiptUrl = uploadData.url
      }
    }

    const { data, error } = await client.database
      .from('transactions')
      .insert([{
        user_id: userId,
        type,
        amount,
        category,
        date,
        description: description || null,
        receipt_url: receiptUrl
      }])
      .select()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ transaction: data?.[0] })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
