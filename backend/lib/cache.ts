const endpoint = () => process.env.UPSTASH_REDIS_REST_URL?.replace(/\/+$/, '');
const token = () => process.env.UPSTASH_REDIS_REST_TOKEN;

async function command(args: (string | number)[]) {
  const url = endpoint();
  const auth = token();
  if (!url || !auth) return null;
  const r = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${auth}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
    cache: 'no-store',
  });
  if (!r.ok) throw new Error('Redis cache unavailable');
  return (await r.json()).result;
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    const value = await command(['GET', key]);
    return typeof value === 'string' ? (JSON.parse(value) as T) : null;
  } catch {
    return null;
  }
}

export async function cacheSet(key: string, value: unknown, ttlSeconds = 30) {
  try {
    await command(['SETEX', key, ttlSeconds, JSON.stringify(value)]);
  } catch {
    /* cache failure must not break a read path */
  }
}

export async function cacheDel(...keys: string[]) {
  if (!keys.length) return;
  try {
    await command(['DEL', ...keys]);
  } catch {
    /* cache invalidation must not break a write path */
  }
}

export async function cacheIncr(key: string): Promise<number | null> {
  try {
    const result = await command(['INCR', key]);
    return typeof result === 'number' ? result : null;
  } catch {
    return null;
  }
}

export async function invalidateTeacherCaches(teacherId?: string) {
  await Promise.all([
    cacheIncr('cache:teacher-search:ver'),
    teacherId ? cacheDel(`cache:teacher:${teacherId}`) : Promise.resolve(),
  ]);
}
