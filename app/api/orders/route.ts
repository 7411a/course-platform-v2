import { NextRequest, NextResponse } from 'next/server';
import { productionDb } from '@/lib/productionDb';
import notificationAutomation from '@/lib/notification-automation';

// Default orders data
const defaultOrders = [];

export async function GET(request: NextRequest) {
  try {
    // Get query parameters
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const status = searchParams.get('status');
    const limit = parseInt(searchParams.get('limit') || '10');
    const offset = parseInt(searchParams.get('offset') || '0');
    
    // Read orders data
    const orders = await productionDb.readData('orders', defaultOrders);
    
    // Filter orders
    let filteredOrders = orders;
    
    if (userId) {
      filteredOrders = filteredOrders.filter(order => order.userId === userId);
    }
    
    if (status) {
      filteredOrders = filteredOrders.filter(order => order.status === status);
    }
    
    // Apply pagination
    const paginatedOrders = filteredOrders
      .slice(offset, offset + limit)
      .map(order => ({
        ...order,
        // Add computed fields
        formattedAmount: new Intl.NumberFormat('lo-LA', {
          style: 'currency',
          currency: order.currency || 'LAK'
        }).format(order.amount),
        daysSinceOrder: Math.floor(
          (new Date().getTime() - new Date(order.createdAt).getTime()) / (1000 * 60 * 60 * 24)
        )
      }));
    
    // Calculate summary statistics
    const totalAmount = filteredOrders.reduce((sum, order) => sum + order.amount, 0);
    const statusCounts = filteredOrders.reduce((acc, order) => {
      acc[order.status] = (acc[order.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    return NextResponse.json({
      success: true,
      data: paginatedOrders,
      total: filteredOrders.length,
      page: Math.floor(offset / limit) + 1,
      totalPages: Math.ceil(filteredOrders.length / limit),
      summary: {
        totalAmount,
        totalOrders: filteredOrders.length,
        statusCounts
      }
    });
    
  } catch (error) {
    console.error('Error fetching orders:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການດຶງຂໍ້ມູນຄຳສັ່ງຊື້' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId, courseId, courseName, amount, paymentMethod } = await request.json();
    
    if (!userId || !courseId || !amount) {
      return NextResponse.json(
        { error: 'ຂໍ້ມູນບໍ່ຄົບຖ້ວນ: ຈຳເປັນຕ້ອງມີ userId, courseId, ແລະ amount' },
        { status: 400 }
      );
    }
    
    // Read existing orders
    const orders = await productionDb.readData('orders', defaultOrders);
    
    // Generate transaction ID
    const transactionId = `TXN${String(Date.now()).slice(-6)}`;
    
    // Create new order
    const newOrder = {
      id: (orders.length + 1).toString(),
      userId,
      courseId,
      courseName: courseName || `ຄອສ ${courseId}`,
      amount,
      currency: 'LAK' as const,
      status: 'PENDING' as const,
      paymentMethod: paymentMethod || 'BCEL_ONE',
      transactionId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    // Add to orders array
    orders.push(newOrder);
    
    // Save to database
    await productionDb.writeData('orders', orders);
    
    // 🔔 ສົ່ງ notification ອັດຕະໂນມັດສຳລັບ order ໃຫມ່
    try {
      await notificationAutomation.notifyNewOrder(newOrder);
      console.log(`✅ New order notification sent for order: ${newOrder.id}`);
    } catch (notifError) {
      console.error('❌ Failed to send new order notification:', notifError);
      // ບໍ່ໃຫ້ notification error ກະທົບ order creation
    }
    
    return NextResponse.json({
      success: true,
      data: newOrder,
      message: 'ຄຳສັ່ງຊື້ຖືກສ້າງຂຶ້ນແລ້ວ ແລະ ແຈ້ງເຕືອນຖືກສົ່ງແລ້ວ'
    }, { status: 201 });
    
  } catch (error) {
    console.error('Error creating order:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການສ້າງຄຳສັ່ງຊື້' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const orderId = searchParams.get('id');
    const { status, transactionId } = await request.json();
    
    if (!orderId) {
      return NextResponse.json(
        { error: 'ຈຳເປັນຕ້ອງມີ Order ID' },
        { status: 400 }
      );
    }
    
    // Read existing orders
    const orders = await productionDb.readData('orders', defaultOrders);
    
    // Find order
    const orderIndex = orders.findIndex(order => order.id === orderId);
    if (orderIndex === -1) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບຄຳສັ່ງຊື້' },
        { status: 404 }
      );
    }
    
    // Store previous status for notification logic
    const previousStatus = orders[orderIndex].status;
    
    // Update order
    if (status) orders[orderIndex].status = status;
    if (transactionId) orders[orderIndex].transactionId = transactionId;
    orders[orderIndex].updatedAt = new Date().toISOString();
    
    const updatedOrder = orders[orderIndex];
    
    // Save to database
    await productionDb.writeData('orders', orders);
    
    // 🔔 ສົ່ງ notification ອັດຕະໂນມັດຕາມ status ໃຫມ່
    try {
      if (status && status !== previousStatus) {
        // Cast to proper Order type for notifications
        const orderForNotification = {
          ...updatedOrder,
          currency: updatedOrder.currency as 'LAK' | 'THB',
          status: updatedOrder.status as 'PENDING' | 'COMPLETED' | 'CANCELLED'
        };
        
        switch (status) {
          case 'COMPLETED':
            await notificationAutomation.notifyPaymentSuccess(orderForNotification);
            console.log(`✅ Payment success notification sent for order: ${orderId}`);
            
            // ຖ້າມີ courseId ແລ້ວ ໃຫ້ສົ່ງ course enrollment notification ດ້ວຍ
            if (updatedOrder.courseId) {
              await notificationAutomation.notifyCourseEnrollment(updatedOrder.userId, updatedOrder.courseId);
              console.log(`📚 Course enrollment notification sent for order: ${orderId}`);
            }
            break;
            
          case 'CANCELLED':
            await notificationAutomation.notifyOrderCancelled(orderForNotification);
            console.log(`🚫 Order cancelled notification sent for order: ${orderId}`);
            break;
            
          case 'FAILED':
            await notificationAutomation.notifyPaymentFailed(orderForNotification);
            console.log(`❌ Payment failed notification sent for order: ${orderId}`);
            break;
        }
      }
    } catch (notifError) {
      console.error('❌ Failed to send order status notification:', notifError);
      // ບໍ່ໃຫ້ notification error ກະທົບ order update
    }
    
    return NextResponse.json({
      success: true,
      data: updatedOrder,
      message: 'ຄຳສັ່ງຊື້ຖືກອັບເດດແລ້ວ ແລະ ແຈ້ງເຕືອນຖືກສົ່ງແລ້ວ'
    });
    
  } catch (error) {
    console.error('Error updating order:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການອັບເດດຄຳສັ່ງຊື້' },
      { status: 500 }
    );
  }
}
