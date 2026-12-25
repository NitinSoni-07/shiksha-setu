import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@backend/lib/db';
import { jsonError } from '@backend/lib/http';
import { cacheGet, cacheSet } from '@backend/lib/cache';

const filters = z
  .object({
    classId: z.string().optional(),
    subjectId: z.string().optional(),
    board: z.enum(['CBSE', 'ICSE', 'STATE_BOARD', 'OTHER']).optional(),
    mode: z.enum(['ONLINE', 'OFFLINE']).optional(),
    period: z.enum(['HOURLY', 'WEEKLY', 'MONTHLY']).default('MONTHLY'),
    minFee: z.coerce.number().int().min(0).optional(),
    maxFee: z.coerce.number().int().min(0).optional(),
    city: z.string().max(80).optional(),
    locality: z.string().max(100).optional(),
    experience: z.coerce.number().int().min(0).optional(),
    sort: z.enum(['recommended', 'experience', 'fee_asc', 'fee_desc']).default('recommended'),
  })
  .refine((x) => x.minFee === undefined || x.maxFee === undefined || x.minFee <= x.maxFee, {
    message: 'Minimum fee must not exceed maximum fee.',
  });

export async function GET(req: Request) {
  const u = new URL(req.url);
  const p = filters.safeParse(Object.fromEntries(u.searchParams));
  if (!p.success) return jsonError('Invalid search filters.');

  const f = p.data;
  const cacheKey =
    'cache:teacher-search:' +
    new URLSearchParams([...u.searchParams.entries()].sort(([a], [b]) => a.localeCompare(b))).toString();
  const cached = await cacheGet<unknown[]>(cacheKey);
  if (cached) {
    return NextResponse.json(
      { items: cached },
      { headers: { 'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=60' } }
    );
  }

  const localityTerm = f.locality?.trim();
  let localityTeacherIds: string[] | undefined;
  if (localityTerm) {
    const escaped = localityTerm.replace(/[\\%_]/g, '\\$&');
    const pattern = `%${escaped}%`;
    const rows = await db.$queryRaw<{ id: string }[]>`
      SELECT id FROM "Teacher"
      WHERE active = true AND available = true
        AND EXISTS (
          SELECT 1 FROM unnest("localities") AS loc
          WHERE loc ILIKE ${pattern} ESCAPE '\'
        )
    `;
    localityTeacherIds = rows.map((r) => r.id);
  }

  const cityTerm = f.city?.trim();
  const teachers = await db.teacher.findMany({
    where: {
      active: true,
      available: true,
      ...(cityTerm ? { city: { contains: cityTerm, mode: 'insensitive' as const } } : {}),
      ...(localityTeacherIds !== undefined ? { id: { in: localityTeacherIds } } : {}),
      ...(f.experience ? { experienceYears: { gte: f.experience } } : {}),
      ...(f.classId || f.subjectId || f.board
        ? {
            offerings: {
              some: {
                ...(f.classId ? { classId: f.classId } : {}),
                ...(f.subjectId ? { subjectId: f.subjectId } : {}),
                ...(f.board ? { board: f.board } : {}),
                subject: { is: { active: true } },
              },
            },
          }
        : {}),
      ...(f.mode ? { mode: { in: [f.mode, 'BOTH'] } } : {}),
      prices: {
        some: {
          active: true,
          period: f.period,
          ...(f.classId ? { classId: f.classId } : {}),
          ...(f.subjectId ? { subjectId: f.subjectId } : {}),
          ...(f.mode ? { mode: { in: [f.mode, 'BOTH'] } } : {}),
          ...(f.minFee !== undefined || f.maxFee !== undefined
            ? { amount: { ...(f.minFee !== undefined ? { gte: f.minFee } : {}), ...(f.maxFee !== undefined ? { lte: f.maxFee } : {}) } }
            : {}),
        },
      },
    },
    select: {
      id: true,
      name: true,
      photoUrl: true,
      qualification: true,
      experienceYears: true,
      bio: true,
      city: true,
      localities: true,
      mode: true,
      verified: true,
      offerings: { select: { schoolClass: { select: { name: true } }, subject: { select: { name: true } }, board: true } },
      prices: {
        where: {
          active: true,
          period: f.period,
          ...(f.classId ? { classId: f.classId } : {}),
          ...(f.subjectId ? { subjectId: f.subjectId } : {}),
          ...(f.mode ? { mode: { in: [f.mode, 'BOTH'] } } : {}),
        },
        select: { id: true, classId: true, subjectId: true, period: true, mode: true, amount: true },
        orderBy: { amount: 'asc' },
      },
    },
    take: 40,
    orderBy:
      f.sort === 'experience'
        ? [{ experienceYears: 'desc' }, { verified: 'desc' }]
        : [{ verified: 'desc' }, { experienceYears: 'desc' }],
  });

  const sorted =
    f.sort === 'fee_asc' || f.sort === 'fee_desc'
      ? [...teachers].sort((a, b) => {
          const fa = a.prices[0]?.amount ?? Number.MAX_SAFE_INTEGER;
          const fb = b.prices[0]?.amount ?? Number.MAX_SAFE_INTEGER;
          return f.sort === 'fee_asc' ? fa - fb : fb - fa;
        })
      : teachers;

  await cacheSet(cacheKey, sorted, 15);
  return NextResponse.json(
    { items: sorted },
    { headers: { 'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=60' } }
  );
}
