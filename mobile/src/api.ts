import { appConfig } from './config';

let authToken: string | null = null;

export function setApiToken(token: string | null) {
  authToken = token;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const url = `${appConfig.apiBaseUrl}${path.startsWith('/') ? path : `/${path}`}`;
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Client-Platform': 'mobile',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const text = await response.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = data?.error || `Request failed (${response.status}).`;
    throw new ApiError(message, response.status);
  }

  return data as T;
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function formatMode(mode: string): string {
  if (mode === 'OFFLINE') return 'Home Tuition';
  if (mode === 'ONLINE') return 'Online';
  return 'Home & Online';
}

export function formatPeriod(period: string): string {
  if (period === 'HOURLY') return '/hr';
  if (period === 'WEEKLY') return '/wk';
  return '/mo';
}
