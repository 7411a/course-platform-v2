import { NextRequest, NextResponse } from 'next/server';
import { productionDb } from '@/lib/productionDb';

interface PushSubscriptionRecord {
  id: string;
  userId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  createdAt: string;
}

// ສະໝັກຮັບ push notifications
export async function POST(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');
    if (!userId) return NextResponse.json({ error: 'ບໍ່ພົບຂໍ້ມູນຜູ້ໃຊ້' }, { status: 401 });

    const { endpoint, keys } = await request.json();
    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      return NextResponse.json({ error: 'ຂໍ້ມູນ subscription ບໍ່ຄົບຖ້ວນ' }, { status: 400 });
    }

    const subs = await productionDb.readData<PushSubscriptionRecord[]>('pushSubscriptions', []);

    // Upsert by (userId, endpoint)
    const existingIdx = subs.findIndex(s => s.userId === userId && s.endpoint === endpoint);
    const record: PushSubscriptionRecord = {
      id: existingIdx !== -1 ? subs[existingIdx].id : productionDb.generateId(),
      userId,
      endpoint,
      p256dh: keys.p256dh,
      auth: keys.auth,
      createdAt: existingIdx !== -1 ? subs[existingIdx].createdAt : new Date().toISOString(),
    };

    if (existingIdx !== -1) subs[existingIdx] = record; else subs.push(record);
    await productionDb.writeData('pushSubscriptions', subs);

    return NextResponse.json({ message: 'ສະໝັກຮັບການແຈ້ງເຕືອນສຳເລັດ', subscriptionId: record.id });
  } catch (error) {
    console.error('Push subscription error:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດໃນການສະໝັກຮັບການແຈ້ງເຕືອນ' }, { status: 500 });
  }
}

// ຍົກເລີກການຮັບ push notifications
export async function DELETE(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');
    const { searchParams } = new URL(request.url);
    const endpoint = searchParams.get('endpoint');
    if (!userId) return NextResponse.json({ error: 'ບໍ່ພົບຂໍ້ມູນຜູ້ໃຊ້' }, { status: 401 });
    if (!endpoint) return NextResponse.json({ error: 'ບໍ່ພົບ endpoint' }, { status: 400 });

    const subs = await productionDb.readData<PushSubscriptionRecord[]>('pushSubscriptions', []);
    const updated = subs.filter(s => !(s.userId === userId && s.endpoint === endpoint));
    await productionDb.writeData('pushSubscriptions', updated);

    return NextResponse.json({ message: 'ຍົກເລີກການຮັບການແຈ້ງເຕືອນສຳເລັດ' });
  } catch (error) {
    console.error('Push unsubscribe error:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດໃນການຍົກເລີກການແຈ້ງເຕືອນ' }, { status: 500 });
  }
}

// ດຶງລາຍການ subscriptions ຂອງຜູ້ໃຊ້
export async function GET(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');
    if (!userId) return NextResponse.json({ error: 'ບໍ່ພົບຂໍ້ມູນຜູ້ໃຊ້' }, { status: 401 });

    const subs = await productionDb.readData<PushSubscriptionRecord[]>('pushSubscriptions', []);
    const userSubs = subs.filter(s => s.userId === userId).map(s => ({ id: s.id, endpoint: s.endpoint, createdAt: s.createdAt }));

    return NextResponse.json({ subscriptions: userSubs });
  } catch (error) {
    console.error('Get subscriptions error:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດໃນການດຶງຂໍ້ມູນ' }, { status: 500 });
  }
}
