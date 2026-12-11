import type { AuthSession, ValidationField } from '@/types';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';
let accessToken: string | null = null;
let refreshPromise: Promise<AuthSession | null> | null = null;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: { fields?: ValidationField[] } & Record<string, unknown>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: { fields?: ValidationField[] } & Record<string, unknown>,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function clearAccessToken(): void {
  accessToken = null;
}

function emitSessionExpired(): void {
  window.dispatchEvent(new Event('admitone:session-expired'));
}

interface ErrorEnvelope {
  error?: {
    code?: string;
    message?: string;
    details?: { fields?: ValidationField[] } & Record<string, unknown>;
  };
}

async function readError(response: Response): Promise<ApiError> {
  let envelope: ErrorEnvelope | null = null;
  try {
    envelope = (await response.json()) as ErrorEnvelope;
  } catch {
    envelope = null;
  }

  return new ApiError(
    response.status,
    envelope?.error?.code ?? 'REQUEST_FAILED',
    envelope?.error?.message ?? 'The request could not be completed.',
    envelope?.error?.details,
  );
}

async function readSuccess<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  const body = (await response.json()) as T & { data?: unknown };
  // Unwrap `{ data: ... }` envelopes while keeping `{ data, meta }` lists intact.
  if (body && typeof body === 'object' && 'data' in body && !('meta' in body)) {
    return body.data as T;
  }
  return body as T;
}

export async function refreshSession(): Promise<AuthSession | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const response = await fetch(`${API_BASE}/api/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      if (!response.ok) {
        accessToken = null;
        return null;
      }
      const payload = (await response.json()) as { data: AuthSession };
      accessToken = payload.data.accessToken;
      return payload.data;
    } catch {
      accessToken = null;
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  skipAuthRefresh?: boolean;
  signal?: AbortSignal;
}

async function send(path: string, options: RequestOptions, retry: boolean): Promise<Response> {
  const headers = new Headers(options.headers);
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
  if (options.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method: options.method ?? 'GET',
    credentials: 'include',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    signal: options.signal,
  });

  if (
    response.status === 401 &&
    retry &&
    !options.skipAuthRefresh &&
    !path.startsWith('/api/auth/login') &&
    !path.startsWith('/api/auth/register')
  ) {
    const session = await refreshSession();
    if (session) {
      return send(path, options, false);
    }
    clearAccessToken();
    emitSessionExpired();
  }

  return response;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await send(path, options, true);
  if (!response.ok) throw await readError(response);
  return readSuccess<T>(response);
}

export async function loginRequest(input: {
  email: string;
  password: string;
}): Promise<AuthSession> {
  const response = await send(
    '/api/auth/login',
    { method: 'POST', body: input, skipAuthRefresh: true },
    false,
  );
  if (!response.ok) throw await readError(response);
  const payload = (await response.json()) as { data: AuthSession };
  accessToken = payload.data.accessToken;
  return payload.data;
}

export async function registerRequest(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthSession> {
  const response = await send(
    '/api/auth/register',
    { method: 'POST', body: input, skipAuthRefresh: true },
    false,
  );
  if (!response.ok) throw await readError(response);
  const payload = (await response.json()) as { data: AuthSession };
  accessToken = payload.data.accessToken;
  return payload.data;
}

export async function logoutRequest(): Promise<void> {
  const response = await fetch(`${API_BASE}/api/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  });
  if (!response.ok && response.status !== 401) throw await readError(response);
  accessToken = null;
}

export function asApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  return new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server. Check your connection.');
}

export function isValidationError(error: unknown): error is ApiError {
  return error instanceof ApiError && error.code === 'VALIDATION_ERROR';
}
