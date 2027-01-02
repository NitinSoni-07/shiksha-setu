import { NextResponse } from 'next/server';
import { getSession } from '@backend/lib/auth';
import { jsonError } from '@backend/lib/http';

export async function GET() {
  const user = await getSession();
  if (!user) return jsonError('Unauthorized', 401);
  return NextResponse.json({ ok: true, user });
}
