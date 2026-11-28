const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  count?: number;
  error?: string;
}

function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem('narisafe_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function apiRequest<T>(method: 'GET' | 'POST' | 'PATCH' | 'DELETE', path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  const rawText = await res.text();
  let json: ApiEnvelope<T> | null = null;
  try {
    json = rawText ? (JSON.parse(rawText) as ApiEnvelope<T>) : null;
  } catch {
    throw new Error(
      `Server returned a non-JSON response (HTTP ${res.status}): ${rawText.slice(0, 120)}`
    );
  }

  if (!res.ok || !json || !json.success) {
    throw new Error(json?.error ?? `Request failed (HTTP ${res.status})`);
  }
  return json.data;
}

export function apiGet<T>(path: string): Promise<T> {
  return apiRequest<T>('GET', path);
}

export function apiPost<T, B = unknown>(path: string, body: B): Promise<T> {
  return apiRequest<T>('POST', path, body);
}

export function apiPatch<T, B = unknown>(path: string, body: B): Promise<T> {
  return apiRequest<T>('PATCH', path, body);
}

export function apiDelete<T>(path: string): Promise<T> {
  return apiRequest<T>('DELETE', path);
}
