import { NextRequest, NextResponse } from 'next/server';

export async function proxy(request: NextRequest) {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

  let res: Response;
  try {
    res = await fetch(`${baseUrl}/api/auth/me`, {
      headers: {
        cookie: request.headers.get('cookie') || '',
      },
    });
  } catch {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (!res.ok) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  const { user } = await res.json();
  const path = request.nextUrl.pathname;

  if (user.onboardingComplete === false && path !== '/onboarding' && !path.startsWith('/onboarding/')) {
    return NextResponse.redirect(new URL('/onboarding', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/pantry/:path*', '/onboarding/:path*'],
};
