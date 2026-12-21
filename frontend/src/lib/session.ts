/**
 * Client-side session cookie helpers.
 *
 * The `session` cookie is written directly onto the Vercel domain (vercel.app)
 * via document.cookie so the Edge proxy (src/proxy.ts) can read it on every
 * page navigation. The httpOnly `token` cookie is managed by the Render backend
 * and is used by all backend API calls via `credentials: 'include'`.
 *
 * Why document.cookie instead of relying on Set-Cookie from Render:
 *   The browser stores Set-Cookie responses under the domain that sent the
 *   response (onrender.com). The Edge proxy runs on vercel.app and can only
 *   read cookies stored under vercel.app. Writing via document.cookie on the
 *   Vercel page stores the cookie under vercel.app — the correct domain.
 */

const SEVEN_DAYS = 7 * 24 * 60 * 60; // seconds

/** Write the session JWT onto the current (Vercel) domain. */
export function writeSessionCookie(token: string): void {
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `session=${token}; Path=/; Max-Age=${SEVEN_DAYS}; SameSite=Lax${secure}`;
}

/** Expire the session cookie immediately (triggers proxy to block protected routes). */
export function clearSessionCookie(): void {
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `session=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
}
