import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';

export function authenticateUser(request: NextRequest): string | null {
  const token = request.cookies.get('token')?.value;
  
  if (!token) {
    return null;
  }

  const payload = verifyToken(token);
  return payload?.userId ? String(payload.userId) : null;
}

export function requireAuth(handler: (request: NextRequest, userId: string) => Promise<NextResponse>) {
  return async (request: NextRequest) => {
    const userId = authenticateUser(request);
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    return handler(request, userId);
  };
}

export type RouteHandler<Ctx = Record<string, unknown>> = (
  request: NextRequest,
  context?: Ctx
) => Promise<NextResponse> | NextResponse;

export function withAuth<Ctx = Record<string, unknown>>(handler: RouteHandler<Ctx>): RouteHandler<Ctx> {
  return async (request: NextRequest, context?: Ctx) => {
    const token = request.cookies.get('token')?.value;
    
    if (!token) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    const modifiedRequest = new NextRequest(request.url, {
      method: request.method,
      headers: {
        ...Object.fromEntries(request.headers.entries()),
        'x-user-id': String(payload.userId)
      }
    });

    return handler(modifiedRequest as NextRequest, context);
  };
}
