import { NextRequest, NextResponse } from 'next/server';

export function middleware(request: NextRequest) {
  const isMaintenance =
    process.env.VERCEL === '1' || process.env.MAINTENANCE_MODE === 'true';

  if (!isMaintenance) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;

  // Allow maintenance page, Next.js internals, static assets, APIs, and admin
  if (
    pathname === '/maintenance' ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/images') ||
    pathname === '/favicon.ico' ||
    pathname === '/icon.svg' ||
    pathname === '/apple-icon.svg'
  ) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = '/maintenance';
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
