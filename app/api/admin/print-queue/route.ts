import { NextRequest, NextResponse } from 'next/server';
import { productionDb } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';

interface PrintJob {
  id: string;
  orderId: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  items: {
    name: string;
    quantity: number;
    price: number;
    total: number;
  }[];
  subtotal: number;
  tax?: number;
  shipping?: number;
  total: number;
  paymentMethod: string;
  orderDate: string;
  notes?: string;
  status: 'pending' | 'printed' | 'failed';
  createdAt: string;
  printedAt?: string;
}

// Function to verify admin token
async function verifyAdminToken(request: NextRequest): Promise<boolean> {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return false;
    }

    const token = authHeader.substring(7);
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-super-secret-key-for-course-platform-2024') as jwt.JwtPayload & { userId: string };
    
    const users = await productionDb.readData<any[]>('users', []);
    const user = users.find(u => String(u.id) === String(decoded.userId));
    
    return user && user.role === 'ADMIN';
  } catch {
    return false;
  }
}

// GET: ດຶງລາຍການງານພິມທີ່ລໍຖ້າການດຳເນີນການ
export async function GET(request: NextRequest) {
  try {
    const isAdmin = await verifyAdminToken(request);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    const printJobs = await productionDb.readData<PrintJob[]>('printJobs', []);
    
    let filteredJobs = printJobs.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    if (status) {
      filteredJobs = filteredJobs.filter(job => job.status === status);
    }

    return NextResponse.json({
      printJobs: filteredJobs,
      total: filteredJobs.length,
      pending: printJobs.filter(j => j.status === 'pending').length,
      printed: printJobs.filter(j => j.status === 'printed').length,
      failed: printJobs.filter(j => j.status === 'failed').length
    });

  } catch (error) {
    console.error('Error fetching print jobs:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການດຶງຂໍ້ມູນງານພິມ' },
      { status: 500 }
    );
  }
}

// POST: ເພີ່ມງານພິມໃໝ່ຫຼືອັບເດດສະຖານະ
export async function POST(request: NextRequest) {
  try {
    const isAdmin = await verifyAdminToken(request);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { action, jobId, orderData } = body;

    const printJobs = await productionDb.readData<PrintJob[]>('printJobs', []);

    if (action === 'add' && orderData) {
      // ເພີ່ມງານພິມໃໝ່
      const newPrintJob: PrintJob = {
        id: productionDb.generateId(),
        orderId: orderData.orderId,
        customerName: orderData.customerName,
        customerPhone: orderData.customerPhone,
        customerEmail: orderData.customerEmail,
        items: orderData.items,
        subtotal: orderData.subtotal,
        tax: orderData.tax,
        shipping: orderData.shipping,
        total: orderData.total,
        paymentMethod: orderData.paymentMethod,
        orderDate: orderData.orderDate,
        notes: orderData.notes,
        status: 'pending',
        createdAt: new Date().toISOString()
      };

      printJobs.push(newPrintJob);
      await productionDb.writeData('printJobs', printJobs);

      return NextResponse.json({
        success: true,
        message: 'ເພີ່ມວຽກງານພິມສຳເລັດ',
        printJob: newPrintJob
      });

    } else if (action === 'updateStatus' && jobId) {
      // ອັບເດດສະຖານະວຽກງານພິມ
      const { status, error: errorMessage } = body;
      
      const jobIndex = printJobs.findIndex(job => job.id === jobId);
      if (jobIndex === -1) {
        return NextResponse.json(
          { error: 'ບໍ່ພົບວຽກງານພິມ' },
          { status: 404 }
        );
      }

      printJobs[jobIndex] = {
        ...printJobs[jobIndex],
        status,
        printedAt: status === 'printed' ? new Date().toISOString() : printJobs[jobIndex].printedAt,
        notes: errorMessage ? `${printJobs[jobIndex].notes || ''}\nError: ${errorMessage}` : printJobs[jobIndex].notes
      };

      await productionDb.writeData('printJobs', printJobs);

      return NextResponse.json({
        success: true,
        message: 'ອັບເດດສະຖານະວຽກງານພິມສຳເລັດ',
        printJob: printJobs[jobIndex]
      });

    } else if (action === 'retry' && jobId) {
      // ລອງພິມອີກຄັ້ງ
      const jobIndex = printJobs.findIndex(job => job.id === jobId);
      if (jobIndex === -1) {
        return NextResponse.json(
          { error: 'ບໍ່ພົບວຽກງານພິມ' },
          { status: 404 }
        );
      }

      printJobs[jobIndex] = {
        ...printJobs[jobIndex],
        status: 'pending',
        printedAt: undefined
      };

      await productionDb.writeData('printJobs', printJobs);

      return NextResponse.json({
        success: true,
        message: 'ຣີເຊັດວຽກງານພິມສຳເລັດ',
        printJob: printJobs[jobIndex]
      });

    } else {
      return NextResponse.json(
        { error: 'ຂໍ້ມູນບໍ່ຖືກຕ້ອງ' },
        { status: 400 }
      );
    }

  } catch (error) {
    console.error('Error processing print job:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການຈັດການວຽກງານພິມ' },
      { status: 500 }
    );
  }
}

// DELETE: ລົບວຽກງານພິມ
export async function DELETE(request: NextRequest) {
  try {
    const isAdmin = await verifyAdminToken(request);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const jobId = searchParams.get('jobId');

    if (!jobId) {
      return NextResponse.json(
        { error: 'ຕ້ອງລະບຸ jobId' },
        { status: 400 }
      );
    }

    const printJobs = await productionDb.readData<PrintJob[]>('printJobs', []);
    const filteredJobs = printJobs.filter(job => job.id !== jobId);

    if (filteredJobs.length === printJobs.length) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບວຽກງານພິມ' },
        { status: 404 }
      );
    }

    await productionDb.writeData('printJobs', filteredJobs);

    return NextResponse.json({
      success: true,
      message: 'ລົບວຽກງານພິມສຳເລັດ'
    });

  } catch (error) {
    console.error('Error deleting print job:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການລົບວຽກງານພິມ' },
      { status: 500 }
    );
  }
}
