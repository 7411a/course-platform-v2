import { NextResponse } from 'next/server';

export async function POST() {
  const response = NextResponse.json({
    message: 'ການລຶບ token ສຳເລັດ',
    success: true
  });

  // Clear the HTTP-only cookie
  response.cookies.set('token', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 0, // Expire immediately
    path: '/'
  });

  // Add header to instruct frontend to clear localStorage
  response.headers.set('X-Clear-Storage', 'true');

  return response;
}
