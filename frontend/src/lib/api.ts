import type { User, PantryItem } from './types';

// All API requests go directly to the Render backend.
// NEXT_PUBLIC_API_URL is set to the full Render URL in production.
// The browser includes credentials (the httpOnly token cookie on onrender.com)
// on every call; the session cookie is managed separately on the Vercel domain
// via document.cookie in each page's submit handler.
const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.ok) {
    return res.json() as Promise<T>;
  }
  const body = await res.json().catch(() => ({}));
  throw new Error((body as { error?: string }).error || 'Request failed');
}

// Auth

export async function register(
  name: string,
  phone: string,
  password: string,
): Promise<{ user: User; sessionToken: string }> {
  const res = await fetch(`${BASE_URL}/api/auth/register`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, phone, password }),
  });
  return handleResponse<{ user: User; sessionToken: string }>(res);
}

export async function login(
  phone: string,
  password: string,
): Promise<{ user: User; sessionToken: string }> {
  const res = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, password }),
  });
  return handleResponse<{ user: User; sessionToken: string }>(res);
}

export async function logout(): Promise<void> {
  const res = await fetch(`${BASE_URL}/api/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  });
  return handleResponse<void>(res);
}

export async function getMe(): Promise<{ user: User }> {
  const res = await fetch(`${BASE_URL}/api/auth/me`, {
    credentials: 'include',
  });
  return handleResponse<{ user: User }>(res);
}

// Pantry

export async function getPantry(): Promise<{ items: PantryItem[] }> {
  const res = await fetch(`${BASE_URL}/api/pantry`, {
    credentials: 'include',
  });
  return handleResponse<{ items: PantryItem[] }>(res);
}

export async function addItem(
  item: Omit<PantryItem, 'id' | 'userId' | 'updatedAt'>,
): Promise<{ item: PantryItem }> {
  const res = await fetch(`${BASE_URL}/api/pantry`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(item),
  });
  return handleResponse<{ item: PantryItem }>(res);
}

export async function updateItem(
  id: string,
  fields: Partial<Omit<PantryItem, 'id' | 'userId' | 'updatedAt'>>,
): Promise<{ item: PantryItem }> {
  const res = await fetch(`${BASE_URL}/api/pantry/${id}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(fields),
  });
  return handleResponse<{ item: PantryItem }>(res);
}

export async function deleteItem(id: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/api/pantry/${id}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  return handleResponse<void>(res);
}

export async function completeOnboarding(): Promise<{ sessionToken: string }> {
  const res = await fetch(`${BASE_URL}/api/auth/complete-onboarding`, {
    method: 'POST',
    credentials: 'include',
  });
  return handleResponse<{ sessionToken: string }>(res);
}

export async function bulkAddItems(
  items: Array<Omit<PantryItem, 'id' | 'userId' | 'updatedAt'>>,
): Promise<{ items: PantryItem[]; sessionToken: string }> {
  const res = await fetch(`${BASE_URL}/api/pantry/bulk`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  });
  return handleResponse<{ items: PantryItem[]; sessionToken: string }>(res);
}
