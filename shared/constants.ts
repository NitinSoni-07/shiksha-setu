import type { Board, TuitionMode } from './types';

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72;

export const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const EMAIL_VERIFICATION_EXPIRY_MINUTES = 30;
export const RESEND_COOLDOWN_SECONDS = 60;
export const MAX_VERIFICATION_EMAILS_PER_HOUR = 5;

export const TUITION_MODES: readonly TuitionMode[] = ['ONLINE', 'OFFLINE', 'BOTH'] as const;
export const BOARDS: readonly Board[] = ['CBSE', 'ICSE', 'STATE_BOARD', 'OTHER'] as const;

export const TUITION_MODE_LABELS: Record<string, string> = {
  ONLINE: 'Online',
  OFFLINE: 'Home tuition',
  BOTH: 'Online & Home',
};

export const BOARD_LABELS: Record<string, string> = {
  CBSE: 'CBSE',
  ICSE: 'ICSE',
  STATE_BOARD: 'State Board',
  OTHER: 'Other',
};
