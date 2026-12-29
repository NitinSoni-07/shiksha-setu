import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@backend/lib/db';
import { requireRole } from '@backend/lib/auth';
import { jsonError } from '@backend/lib/http';
import { siteConfig } from '@shared/site-config';

const schema = z.object({
  enquiryId: z.string().min(1),
});

export async function POST(req: Request) {
  const user = await requireRole('PARENT');
  if (!user) return jsonError('Please sign in as a parent to pay fees.', 401);

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError('Enquiry ID is required.');

  const enquiry = await db.enquiry.findFirst({
    where: { id: parsed.data.enquiryId, parentId: user.id },
    include: {
      teacher: { select: { id: true, name: true } },
      student: { select: { name: true } },
      payments: { where: { status: 'PAID' }, select: { id: true } },
    },
  });

  if (!enquiry) return jsonError('Enquiry not found.', 404);
  if (enquiry.status === 'CANCELLED' || enquiry.status === 'REJECTED') {
    return jsonError('Cannot pay for a cancelled or rejected enquiry.', 409);
  }
  if (enquiry.payments.length > 0) {
    return jsonError('This enquiry fee has already been paid.', 409);
  }
  if (!enquiry.quotedAmount || enquiry.quotedAmount < 1) {
    return jsonError('Quoted fee is not available on this enquiry yet.', 400);
  }

  const amount = enquiry.quotedAmount;
  const commissionAmount = Math.round((amount * siteConfig.platformCommissionPercent) / 100);
  const teacherPayout = Math.max(0, amount - commissionAmount);

  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

  let provider: 'RAZORPAY' | 'DEMO' = 'DEMO';
  let orderId = `demo_order_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;

  if (keyId && keySecret) {
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amount * 100,
        currency: 'INR',
        receipt: enquiry.id.slice(0, 40),
        notes: {
          enquiryId: enquiry.id,
          teacherName: enquiry.teacher.name,
          studentName: enquiry.student.name,
        },
      }),
    });
    if (!rzpRes.ok) {
      return jsonError('Could not initiate Razorpay order right now.', 502);
    }
    const rzpOrder = (await rzpRes.json()) as { id: string };
    provider = 'RAZORPAY';
    orderId = rzpOrder.id;
  }

  const payment = await db.payment.create({
    data: {
      enquiryId: enquiry.id,
      parentId: user.id,
      teacherId: enquiry.teacherId,
      amount,
      commissionAmount,
      teacherPayout,
      currency: 'INR',
      provider,
      orderId,
      status: 'CREATED',
    },
  });

  return NextResponse.json({
    ok: true,
    mode: provider,
    keyId: provider === 'RAZORPAY' ? keyId : undefined,
    orderId: payment.orderId,
    paymentRecordId: payment.id,
    amount,
    commissionAmount,
    teacherPayout,
    commissionPercent: siteConfig.platformCommissionPercent,
    currency: 'INR',
    description: `${enquiry.teacher.name} · ${enquiry.student.name}`,
  });
}
