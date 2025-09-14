import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 Debug API called');
    
    // Enhanced authentication check similar to upload-image API
    let isAuthenticated = false;
    
    // Method 1: Try Authorization header
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');
    console.log('Token:', token);
    
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
        if (decoded.role === 'admin' || decoded.role === 'ADMIN') {
          isAuthenticated = true;
          console.log('✅ Debug API: Authenticated via Authorization header');
        }
      } catch (error) {
        console.log('❌ Invalid JWT token');
      }
    }
    
    // Method 4: Development fallback
    if (!isAuthenticated && process.env.NODE_ENV !== 'production') {
      isAuthenticated = true;
      console.log('✅ Debug API: Authenticated via development fallback');
    }

    if (!isAuthenticated) {
      console.log('❌ Debug API: Authentication failed');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Authentication working!',
      token: token
    });

  } catch (error) {
    console.error('Debug API Error:', error);
    return NextResponse.json({ 
      error: 'Debug API failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
