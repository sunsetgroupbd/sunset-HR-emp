import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Public paths that do not require auth (login, static assets, images, icons, manifests)
  if (
    pathname.startsWith('/login') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.match(/\.(png|jpg|jpeg|gif|svg|ico|webp|webmanifest)$/i)
  ) {
    return NextResponse.next();
  }

  // Check auth cookies (hr_access or hr_refresh)
  const hasAccess = request.cookies.has('hr_access');
  const hasRefresh = request.cookies.has('hr_refresh');

  if (!hasAccess && !hasRefresh) {
    const loginUrl = new URL('/login', request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp|webmanifest)$).*)'],
};
