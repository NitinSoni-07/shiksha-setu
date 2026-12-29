import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@backend/lib/db';
import { jsonError } from '@backend/lib/http';
import { cacheGet, cacheSet } from '@backend/lib/cache';

const filters = z.object({
  classId: z.string().optional(),
  board: z.enum(['CBSE', 'ICSE', 'STATE_BOARD', 'OTHER']).optional(),
  mode: z.enum(['ONLINE', 'OFFLINE']).optional(),
  city: z.string().max(80).optional(),
  locality: z.string().max(100).optional(),
  sort: z.enum(['newest', 'oldest', 'class']).default('newest'),
});

export async function GET(req: Request) {
  const u = new URL(req.url);
  const p = filters.safeParse(Object.fromEntries(u.searchParams));
  if (!p.success) return jsonError('Invalid student search filters.');

  const f = p.data;
  const cacheKey =
    'cache:student-needs:' +
    new URLSearchParams([...u.searchParams.entries()].sort(([a], [b]) => a.localeCompare(b))).toString();
  const cached = await cacheGet<unknown[]>(cacheKey);
  if (cached) {
    return NextResponse.json(
      { items: cached },
      { headers: { 'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=60' } }
    );
  }

  const cityTerm = f.city?.trim();
  const localityTerm = f.locality?.trim();

  const orderBy =
    f.sort === 'oldest'
      ? [{ createdAt: 'asc' as const }]
      : f.sort === 'class'
        ? [{ schoolClass: { sortOrder: 'asc' as const } }, { createdAt: 'desc' as const }]
        : [{ createdAt: 'desc' as const }];

  // Select strictly non-identifying learning-need fields; never expose student or parent PII.
  const rows = await db.student.findMany({
    where: {
      parent: { status: 'ACTIVE' },
      ...(f.classId ? { classId: f.classId } : {}),
      ...(f.board ? { board: f.board } : {}),
      ...(f.mode ? { preferredMode: { in: [f.mode, 'BOTH'] } } : {}),
      ...(cityTerm ? { city: { contains: cityTerm, mode: 'insensitive' as const } } : {}),
      ...(localityTerm ? { locality: { contains: localityTerm, mode: 'insensitive' as const } } : {}),
    },
    select: {
      id: true,
      classId: true,
      board: true,
      preferredMode: true,
      city: true,
      locality: true,
      subjectNote: true,
      createdAt: true,
      schoolClass: { select: { name: true } },
      subjects: { select: { subject: { select: { name: true } } } },
      _count: { select: { applications: true } },
    },
    orderBy,
    take: 60,
  });

  const items = rows.map((r) => ({
    id: r.id,
    refCode: `REQ-${r.id.slice(-6).toUpperCase()}`,
    classId: r.classId,
    className: r.schoolClass.name,
    board: r.board,
    preferredMode: r.preferredMode,
    city: r.city,
    locality: r.locality,
    subjects: r.subjects.map((s) => s.subject.name),
    subjectNote: r.subjectNote,
    postedAt: r.createdAt.toISOString(),
    applicationsCount: r._count.applications,
  }));

  await cacheSet(cacheKey, items, 15);
  return NextResponse.json(
    { items },
    { headers: { 'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=60' } }
  );
}
