export const appConfig = {
  appName: 'ShikshaSetu',
  tagline: 'Verified Home & Online Tutors',
  apiBaseUrl: (process.env.EXPO_PUBLIC_API_URL || 'https://shiksha-setu-mauve.vercel.app').replace(/\/+$/, ''),
  primaryCity: 'Ranchi',
} as const;
