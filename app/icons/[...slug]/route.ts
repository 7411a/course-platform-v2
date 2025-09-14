import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

// 1x1 transparent PNG (base64)
const PNG_1x1_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR4nGNgYAAAAAMAASsJTYQAAAAASUVORK5CYII=';

export async function GET() {
  const bytes = Buffer.from(PNG_1x1_BASE64, 'base64');
  return new NextResponse(bytes, {
    status: 200,
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=604800, immutable',
    },
  });
}
