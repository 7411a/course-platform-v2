import { NextRequest, NextResponse } from 'next/server';

// Proxy POST to the canonical admin payment verification endpoint for compatibility with tests/clients
export async function POST(request: NextRequest) {
  const url = new URL(request.url);
  // Extract orderId from query to body if needed
  const orderIdFromQuery = url.searchParams.get('orderId');
  const auth = request.headers.get('authorization') || '';

  try {
    const body = await request.json().catch(() => ({}));
    const payload = {
      orderId: body.orderId || orderIdFromQuery,
      action: body.action || 'approve',
      reason: body.reason,
    };

    const proxyRes = await fetch(`${url.origin}/api/admin/payment-verification`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': auth,
      },
      body: JSON.stringify(payload),
    });

    const data = await proxyRes.json().catch(() => ({}));
    return NextResponse.json(data, { status: proxyRes.status });
  } catch (err) {
    return NextResponse.json({ error: 'Proxy error' }, { status: 500 });
  }
}
