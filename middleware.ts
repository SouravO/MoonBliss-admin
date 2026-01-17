import { NextRequest, NextResponse } from 'next/server';

// This middleware will redirect to login for all routes except allowed paths
export function middleware(request: NextRequest) {
  // Define paths that don't require authentication
  const isPublicPath =
    request.nextUrl.pathname.startsWith('/api/') ||
    request.nextUrl.pathname.startsWith('/_next/static/') ||
    request.nextUrl.pathname.startsWith('/_next/image/') ||
    request.nextUrl.pathname === '/favicon.ico' ||
    request.nextUrl.pathname === '/login' ||
    // Check for image file extensions
    /\.(svg|png|jpg|jpeg|gif|webp)$/.test(request.nextUrl.pathname);

  // Allow access to public paths without authentication
  if (isPublicPath) {
    return NextResponse.next();
  }

  // Since we're using localStorage for auth (client-side),
  // we can't reliably check authentication in middleware
  // So we'll let the client-side AuthContext handle the protection
  // But we can still allow the request to proceed to the client

  return NextResponse.next();
}

// Apply middleware to all routes
export const config = {
  matcher: [
    // Match everything
    '/:path*',
  ],
};