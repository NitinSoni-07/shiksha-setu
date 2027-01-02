import { cookies, headers } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import { db } from './db';
import type { Role } from '@prisma/client';

const secret = () => {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error('SESSION_SECRET must be at least 32 characters');
  return new TextEncoder().encode(value);
};

export async function signSessionToken(user: { id: string; role: Role; sessionVersion?: number }) {
  return new SignJWT({ role: user.role, sv: user.sessionVersion ?? 0 })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(secret());
}

export async function createSession(user: { id: string; role: Role; sessionVersion?: number }) {
  const token = await signSessionToken(user);
  (await cookies()).set('ss_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return token;
}

async function readSessionToken(): Promise<string | null> {
  const authHeader = (await headers()).get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  return (await cookies()).get('ss_session')?.value ?? null;
}

export async function getSession() {
  const token = await readSessionToken();
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (!payload.sub) return null;
    const user = await db.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        name: true,
        email: true,
        mobile: true,
        role: true,
        status: true,
        emailVerifiedAt: true,
        sessionVersion: true,
      },
    });
    if (!user || user.status !== 'ACTIVE' || user.sessionVersion !== payload.sv) return null;
    const { sessionVersion: _version, ...safeUser } = user;
    return safeUser;
  } catch {
    return null;
  }
}

export async function requireRole(role: Role) {
  const user = await getSession();
  if (!user || user.role !== role) return null;
  return user;
}
