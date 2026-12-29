import { NextResponse } from 'next/server';
import { db } from '@backend/lib/db';
import { jsonError } from '@backend/lib/http';
import { cacheGet, cacheSet } from '@backend/lib/cache';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cacheKey = `cache:teacher:${id}`;
  const cached = await cacheGet<any>(cacheKey);
  if (cached) return NextResponse.json({ teacher: cached });

  const teacher = await db.teacher.findFirst({
    where: { id, active: true, available: true },
    include: {
      qualifications: true,
      offerings: {
        where: { subject: { is: { active: true } } },
        include: { schoolClass: true, subject: true },
      },
      prices: {
        where: { active: true, subject: { is: { active: true } } },
        include: { schoolClass: true, subject: true },
        orderBy: { amount: 'asc' },
      },
      reviews: {
        where: { approved: true },
        select: {
          rating: true,
          comment: true,
          createdAt: true,
          parent: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
      },
    },
  });

  if (!teacher) return jsonError('Tutor not found.', 404);

  const activeOfferingKeys = new Set(teacher.offerings.map((o) => `${o.classId}|${o.subjectId}`));
  const validPrices = teacher.prices.filter(
    (p) =>
      activeOfferingKeys.has(`${p.classId}|${p.subjectId}`) &&
      (teacher.mode === 'BOTH' || p.mode === teacher.mode)
  );

  const publicTeacher = {
    ...teacher,
    prices: validPrices,
    reviews: teacher.reviews.map((r) => ({
      ...r,
      parent: { name: `${r.parent.name.split(' ')[0]} · Parent` },
    })),
  };

  await cacheSet(cacheKey, publicTeacher, 30);
  return NextResponse.json({ teacher: publicTeacher });
}
