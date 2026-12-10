import * as SecureStore from 'expo-secure-store';

const cookieStorageKey = 'afya-mobile-auth-cookies';
const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
}

export interface Patient {
  id: string;
  uniqueHealthId: string;
  firstName: string;
  lastName: string;
  sex: string;
  age: number;
  dateOfBirth?: string;
}

export interface LabOrder {
  id: string;
  testName: string;
  testType: string;
  unitPrice?: number | string | null;
  priority: string;
  resultValue: string;
  status: string;
  isCriticalValue?: boolean;
  orderDateTime: string;
  encounter: {
    patient: Patient;
    consultationAppointment?: {
      clinician?: { name: string; department: string };
    };
  };
}

export interface Prescription {
  id: string;
  drugName: string;
  dosage: string;
  frequency: string;
  route: string;
  duration: string;
  quantity: number;
  instructions?: string | null;
  unitPrice?: number | string | null;
}

export interface ConsultationAppointment {
  id: string;
  status: string;
  presentingConcern: string;
  priority: string;
  room?: string | null;
  scheduledAt: string;
  patient: Patient;
  clinician?: { id: string; name: string; department: string };
  encounter?: {
    id: string;
    symptoms: string[];
    symptomNotes?: string | null;
    labOrders: LabOrder[];
    prescriptions: Prescription[];
  } | null;
}

export interface Clinician {
  id: string;
  name: string;
  department: string;
}

export interface CatalogItem {
  id: string;
  category: 'Medicine' | 'Laboratory';
  itemName: string;
  unitPrice: number | string | null;
  isActive: boolean;
}

export interface BillingItem {
  id: string;
  category: string;
  itemName: string;
  quantity: number;
  unitPrice: number | null;
  total: number | null;
  status: string;
  createdAt: string;
  patientName: string;
  uniqueHealthId: string;
}

export interface StaffAccount {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  status: 'Active' | 'Inactive';
  createdAt: string;
}

export class ApiError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = 'ApiError';
  }
}

function getApiUrl(path: string) {
  if (!apiBaseUrl) {
    throw new ApiError('Set EXPO_PUBLIC_API_URL in platforms/mobile_app/.env before connecting.');
  }
  return `${apiBaseUrl}${path.startsWith('/') ? path : `/${path}`}`;
}

function splitSetCookieHeader(value: string) {
  return value.split(/,(?=\s*[^=;,\s]+\s*=)/);
}

async function saveResponseCookies(response: Response) {
  const headers = response.headers as Headers & { getSetCookie?: () => string[] };
  const setCookieValues = headers.getSetCookie?.()
    ?? (response.headers.get('set-cookie') ? splitSetCookieHeader(response.headers.get('set-cookie')!) : []);
  if (setCookieValues.length === 0) return;

  const cookies = new Map<string, string>();
  const storedCookies = await SecureStore.getItemAsync(cookieStorageKey);
  for (const pair of (storedCookies || '').split(';')) {
    const separator = pair.indexOf('=');
    if (separator > 0) cookies.set(pair.slice(0, separator).trim(), pair.slice(separator + 1).trim());
  }

  for (const setCookie of setCookieValues) {
    const pair = setCookie.split(';', 1)[0]?.trim();
    const separator = pair?.indexOf('=') ?? -1;
    if (!pair || separator <= 0) continue;

    const name = pair.slice(0, separator).trim();
    if (/;\s*max-age=0(?:;|$)/i.test(setCookie)) cookies.delete(name);
    else cookies.set(name, pair.slice(separator + 1));
  }

  const cookieHeader = [...cookies].map(([name, value]) => `${name}=${value}`).join('; ');
  if (cookieHeader) await SecureStore.setItemAsync(cookieStorageKey, cookieHeader);
  else await SecureStore.deleteItemAsync(cookieStorageKey);
}

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const cookies = await SecureStore.getItemAsync(cookieStorageKey);
  if (cookies) headers.set('Cookie', cookies);

  let response: Response;
  try {
    response = await fetch(getApiUrl(path), { ...init, headers });
  } catch {
    throw new ApiError('Could not reach the facility server. Check the API URL and network connection.');
  }

  await saveResponseCookies(response);
  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new ApiError('The facility server returned an invalid response.', response.status);
    }
  }

  if (!response.ok) {
    const message = data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
      ? data.error
      : `Request failed (${response.status}).`;
    throw new ApiError(message, response.status);
  }
  return data as T;
}

function cookieHeader() {
  return SecureStore.getItemAsync(cookieStorageKey);
}

async function fetchCsrfToken() {
  const response = await fetch(getApiUrl('/api/auth/csrf'), {
    headers: { Accept: 'application/json' },
  });
  await saveResponseCookies(response);
  if (!response.ok) throw new ApiError('Unable to start secure sign-in.', response.status);

  const data = await response.json() as { csrfToken?: string };
  if (!data.csrfToken) throw new ApiError('The sign-in service did not provide a CSRF token.');
  return data.csrfToken;
}

function authErrorFromCallback(url?: string) {
  if (!url) return null;
  try {
    const callback = new URL(url);
    if (callback.searchParams.get('code') === 'account-deactivated') {
      return 'This account has been deactivated after three incorrect password attempts. Contact an administrator.';
    }
    if (callback.searchParams.has('error')) {
      return 'Email or password is incorrect, or this staff account is inactive.';
    }
  } catch {
    return null;
  }
  return null;
}

export async function signIn(email: string, password: string): Promise<SessionUser> {
  const csrfToken = await fetchCsrfToken();
  const form = new URLSearchParams({
    csrfToken,
    email: email.trim().toLowerCase(),
    password,
    callbackUrl: `${apiBaseUrl}/`,
    json: 'true',
  });
  const cookies = await cookieHeader();
  const response = await fetch(getApiUrl('/api/auth/callback/credentials'), {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
      ...(cookies ? { Cookie: cookies } : {}),
    },
    body: form.toString(),
  });
  await saveResponseCookies(response);

  let callback: { url?: string } = {};
  try {
    callback = await response.json() as { url?: string };
  } catch {
    if (!response.ok) throw new ApiError('The sign-in service returned an invalid response.', response.status);
  }

  if (!response.ok) {
    throw new ApiError(authErrorFromCallback(callback.url) || 'Sign-in failed. Try again.');
  }

  const session = await requestJson<{ user?: SessionUser | null }>('/api/auth/session');
  if (!session.user) {
    throw new ApiError(authErrorFromCallback(callback.url) || 'Email or password is incorrect.');
  }
  return session.user;
}

export async function getSession() {
  const cookies = await cookieHeader();
  if (!cookies) return null;

  const session = await requestJson<{ user?: SessionUser | null }>('/api/auth/session');
  if (!session.user) await SecureStore.deleteItemAsync(cookieStorageKey);
  return session.user ?? null;
}

export async function signOut() {
  try {
    const csrfToken = await fetchCsrfToken();
    const cookies = await cookieHeader();
    await fetch(getApiUrl('/api/auth/signout'), {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
        ...(cookies ? { Cookie: cookies } : {}),
      },
      body: new URLSearchParams({
        csrfToken,
        callbackUrl: `${apiBaseUrl}/`,
        json: 'true',
      }).toString(),
    });
  } finally {
    await SecureStore.deleteItemAsync(cookieStorageKey);
  }
}

export function apiGet<T>(path: string) {
  return requestJson<T>(path);
}

export function apiPost<T>(path: string, body: unknown) {
  return requestJson<T>(path, { method: 'POST', body: JSON.stringify(body) });
}

export function apiPatch<T>(path: string, body: unknown) {
  return requestJson<T>(path, { method: 'PATCH', body: JSON.stringify(body) });
}

export function apiDelete<T>(path: string) {
  return requestJson<T>(path, { method: 'DELETE' });
}

export function clearLocalSession() {
  return SecureStore.deleteItemAsync(cookieStorageKey);
}
