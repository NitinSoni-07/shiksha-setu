import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@backend/lib/db';
import { requireRole } from '@backend/lib/auth';
import { jsonError } from '@backend/lib/http';

const schema = z.object({
  orderId: z.string().min(1),
  paymentId: z.string().min(1).optional(),
  signature: z.string().min(1).optional(),
});

function verifyRazorpaySignature(orderId: string, paymentId: string, signature: string, secret: string): boolean {
  const expected = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(signature, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  const user = await requireRole('PARENT');
  if (!user) return jsonError('Unauthorized.', 401);

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError('Invalid payment confirmation details.');

  const existing = await db.payment.findFirst({
    where: { orderId: parsed.data.orderId, parentId: user.id },
    include: {
      enquiry: { select: { id: true, status: true, student: { select: { name: true } } } },
      teacher: { select: { id: true, name: true, userId: true } },
    },
  });
  if (!existing) return jsonError('Payment order not found.', 404);
  if (existing.status === 'PAID') {
    return NextResponse.json({ ok: true, payment: existing });
  }

  let resolvedPaymentId = parsed.data.paymentId || '';

  if (existing.provider === 'RAZORPAY') {
    const secret = process.env.RAZORPAY_KEY_SECRET?.trim();
    if (!secret || !parsed.data.paymentId || !parsed.data.signature) {
      return jsonError('Razorpay payment signature is missing.', 400);
    }
    if (!verifyRazorpaySignature(existing.orderId, parsed.data.paymentId, parsed.data.signature, secret)) {
      await db.payment.update({ where: { id: existing.id }, data: { status: 'FAILED' } });
      return jsonError('Invalid payment signature.', 400);
    }
  } else {
    resolvedPaymentId = resolvedPaymentId || `demo_pay_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
  }

  const payment = await db.$transaction(async (tx) => {
    const updated = await tx.payment.update({
      where: { id: existing.id },
      data: {
        status: 'PAID',
        paymentId: resolvedPaymentId,
        signature: parsed.data.signature || null,
        paidAt: new Date(),
      },
    });

    if (['PENDING', 'UNDER_REVIEW', 'CONTACTED'].includes(existing.enquiry.status)) {
      await tx.enquiry.update({
        where: { id: existing.enquiryId },
        data: { status: 'CONFIRMED' },
      });
    }

    await tx.notification.create({
      data: {
        userId: user.id,
        title: 'Tuition fee payment received',
        body: `Payment of ₹${updated.amount.toLocaleString('en-IN')} for ${existing.enquiry.student.name} with ${existing.teacher.name} succeeded (${updated.provider}).`,
      },
    });

    if (existing.teacher.userId) {
      await tx.notification.create({
        data: {
          userId: existing.teacher.userId,
          title: 'Fee payment settled',
          body: `Parent paid ₹${updated.amount.toLocaleString('en-IN')} for ${existing.enquiry.student.name}. Your tutor payout share is ₹${updated.teacherPayout.toLocaleString('en-IN')}.`,
        },
      });
    }

    const admins = await tx.user.findMany({ where: { role: 'SUPER_ADMIN', status: 'ACTIVE' }, select: { id: true } });
    if (admins.length) {
      await tx.notification.createMany({
        data: admins.map((a) => ({
          userId: a.id,
          title: 'Online fee payment received',
          body: `₹${updated.amount.toLocaleString('en-IN')} paid for ${existing.teacher.name} (Platform commission: ₹${updated.commissionAmount.toLocaleString('en-IN')}).`,
        })),
      });
    }

    return updated;
  });

  return NextResponse.json({ ok: true, payment });
}
