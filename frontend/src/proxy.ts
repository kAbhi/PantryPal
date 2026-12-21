import { jwtVerify } from 'jose';
import { NextRequest, NextResponse } from 'next/server';

const secret1 = new TextEncoder().encode(process.env.JWT_SECRET);

/**
 * Edge middleware — runs on Vercel before every request to /pantry/* and /onboarding/*.
 *
 * Reads the `session` cookie (a non-httpOnly, signed JWT set by the backend on login/register).
 * Verifies its signature locally using JWT_SECRET — no network call to the backend.
 *
 * Routing rules:
 *  - No valid session  → redirect to /login
 *  - onboardingComplete === false && path starts with /pantry → redirect to /onboarding
 *  - onboardingComplete === true  && path starts with /onboarding → redirect to /pantry
 *  - Otherwise → pass through
 */
export async function proxy(request: NextRequest) {
  const sessionToken = request.cookies.get('session')?.value;

  if (!sessionToken) {
    console.log('[proxy] No session cookie found on', request.nextUrl.pathname);
    return NextResponse.redirect(new URL('/login', request.url));
  }

  let payload: { onboardingComplete?: boolean };
  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET);
    const { payload: verified } = await jwtVerify(sessionToken, secret);
    payload = verified as typeof payload;
  } catch (err) {
    console.error('[proxy] jwtVerify failed:', err);
    return NextResponse.redirect(new URL('/login', request.url));
  }

  const path = request.nextUrl.pathname;

  if (payload.onboardingComplete === false && path.startsWith('/pantry')) {
    return NextResponse.redirect(new URL('/onboarding', request.url));
  }

  if (payload.onboardingComplete === true && path.startsWith('/onboarding')) {
    return NextResponse.redirect(new URL('/pantry', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/pantry/:path*', '/onboarding/:path*'],
};
