import jwt from 'jsonwebtoken';

export interface JWTPayload {
  userId: number | string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-key-for-course-platform-2024';
const JWT_EXPIRES_IN = '7d';

// Generate JWT token
export function generateToken(payload: Omit<JWTPayload, 'iat' | 'exp'>): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

// Verify JWT token
export function verifyToken(token: string): JWTPayload | null {
  try {
    // Get JWT secret at runtime
    const secret = process.env.JWT_SECRET || 'your-super-secret-key-for-course-platform-2024';
    
    console.log('🔍 DEBUG: Verifying token:', token.substring(0, 50) + '...');
    console.log('🔑 DEBUG: JWT_SECRET defined:', !!process.env.JWT_SECRET);
    console.log('🔑 DEBUG: Using secret length:', secret.length);
    
    console.log('🔄 DEBUG: Attempting JWT verification with real token');
    // Verify real JWT token
    const result = jwt.verify(token, secret) as JWTPayload;
    console.log('✅ DEBUG: JWT verification successful, userId:', result.userId);
    return result;
  } catch (error) {
    console.error('❌ Token verification failed:', error);
    return null;
  }
}

// Extract token from Authorization header
export function extractTokenFromHeader(authHeader: string | null): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  return authHeader.substring(7);
}

export default {
  generateToken,
  verifyToken,
  extractTokenFromHeader,
} as const;
