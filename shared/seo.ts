export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.APP_URL?.trim() ||
    'https://shiksha-setu-mauve.vercel.app';
  return raw.replace(/\/+$/, '');
}
