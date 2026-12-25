import { NextResponse } from 'next/server';
import { db } from '@backend/lib/db';
import { cacheGet, cacheSet } from '@backend/lib/cache';

const META_CACHE_KEY = 'cache:meta';
const CACHE_HEADERS = { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' };

export async function GET() {
  const cached = await cacheGet<{ classes: unknown[]; subjects: unknown[] }>(META_CACHE_KEY);
  if (cached) {
    return NextResponse.json(cached, { headers: CACHE_HEADERS });
  }

  const [classes, subjects] = await Promise.all([
    db.schoolClass.findMany({ orderBy: { sortOrder: 'asc' }, select: { id: true, name: true } }),
    db.subject.findMany({ where: { active: true }, orderBy: { name: 'asc' }, select: { id: true, name: true } }),
  ]);

  const payload = { classes, subjects };
  await cacheSet(META_CACHE_KEY, payload, 120);
  return NextResponse.json(payload, { headers: CACHE_HEADERS });
}
