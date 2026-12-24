import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from './constants';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizeIndianMobile(input: string): string {
  let digits = input.replace(/\D/g, '');
  if (digits.length >= 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits.slice(0, 10);
}

export function checkPasswordStrength(password: string) {
  const len = password.length >= PASSWORD_MIN_LENGTH && password.length <= PASSWORD_MAX_LENGTH;
  const letter = /[A-Za-z]/.test(password);
  const num = /[0-9]/.test(password);

  let error = '';
  if (password.length < PASSWORD_MIN_LENGTH) {
    error = `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  } else if (password.length > PASSWORD_MAX_LENGTH) {
    error = `Password must be at most ${PASSWORD_MAX_LENGTH} characters.`;
  } else if (!letter) {
    error = 'Password must include at least one letter.';
  } else if (!num) {
    error = 'Password must include at least one number.';
  }

  return {
    len,
    letter,
    num,
    valid: len && letter && num,
    error,
  };
}
