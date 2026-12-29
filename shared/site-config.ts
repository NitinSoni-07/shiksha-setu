export const siteConfig = {
  siteName: process.env.NEXT_PUBLIC_SITE_NAME || 'ShikshaSetu',
  tagline: process.env.NEXT_PUBLIC_SITE_TAGLINE || 'Verified Home & Online Tutors',
  description:
    process.env.NEXT_PUBLIC_SITE_DESCRIPTION ||
    'Discover verified home tutors, compare transparent tuition fees, and book trusted learning support.',
  primaryCity: process.env.NEXT_PUBLIC_PRIMARY_CITY || 'Ranchi',
  supportPhone: process.env.NEXT_PUBLIC_SUPPORT_PHONE || '+919693000000',
  whatsappNumber: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '919693000000').replace(/\D/g, ''),
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@shikshasetu.in',
  officeAddress: process.env.NEXT_PUBLIC_OFFICE_ADDRESS || 'Lalpur, Ranchi, Jharkhand',
  platformCommissionPercent: Math.min(
    50,
    Math.max(0, Number(process.env.NEXT_PUBLIC_COMMISSION_PERCENT || '15') || 15)
  ),
} as const;

export function getWhatsAppUrl(message?: string): string {
  const defaultMsg = `Hello ${siteConfig.siteName} team, I would like help finding a tutor.`;
  const text = encodeURIComponent(message || defaultMsg);
  return `https://wa.me/${siteConfig.whatsappNumber}?text=${text}`;
}

export function getCallUrl(): string {
  return `tel:${siteConfig.supportPhone.replace(/[^\d+]/g, '')}`;
}

export function getTeacherAvatar(teacherId?: string | null, photoUrl?: string | null): string {
  if (photoUrl) return photoUrl;
  const id = teacherId || 'default';
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return `/avatars/tutor-${(hash % 6) + 1}.svg`;
}
