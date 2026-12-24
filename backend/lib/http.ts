import { NextResponse } from 'next/server';
export function jsonError(message:string, status=400) { return NextResponse.json({error:message},{status}); }
export function clientIp(req:Request) { return req.headers.get('x-real-ip') ?? req.headers.get('cf-connecting-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'; }
