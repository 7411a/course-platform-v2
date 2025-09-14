import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import jwt from 'jsonwebtoken';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');
    
    if (!token) {
      return NextResponse.json({ error: 'ບໍ່ມີສິດອ່ານຂໍ້ມູນ' }, { status: 401 });
    }

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    
    if (decoded.role !== 'ADMIN') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດອ່ານຂໍ້ມູນ' }, { status: 403 });
    }

    const productId = parseInt(params.id);
    
    if (isNaN(productId)) {
      return NextResponse.json({ error: 'Invalid product ID' }, { status: 400 });
    }

    // Get product from database
    const rawProduct = await prisma.product.findFirst({
      where: {
        id: productId,
        is_active: true
      }
    });

    if (!rawProduct) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // Transform product to match frontend expectations
    const product = {
      id: rawProduct.id.toString(),
      name: rawProduct.name,
      title: rawProduct.name,
      description: rawProduct.description || '',
      price: Number(rawProduct.price),
      originalPrice: Number(rawProduct.price),
      currency: 'LAK',
      category: rawProduct.category || '',
      level: 'beginner',
      thumbnail: rawProduct.image_url || '/images/placeholder.jpg',
      image: rawProduct.image_url || '/images/placeholder.jpg',
      images: rawProduct.image_url ? [rawProduct.image_url] : [],
      stock: rawProduct.stock_quantity,
      stock_quantity: rawProduct.stock_quantity,
      isActive: rawProduct.is_active,
      isFeatured: false,
      status: rawProduct.is_active ? 'active' : 'inactive',
      tags: [],
      specifications: {},
      createdAt: rawProduct.created_at.toISOString(),
      updatedAt: rawProduct.updated_at.toISOString(),
    };

    return NextResponse.json(product);

  } catch (error) {
    console.error('Error fetching product:', error);
    return NextResponse.json(
      { error: 'ไม่สามารถดึงข้อมูลสินค้าได้' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');
    
    if (!token) {
      return NextResponse.json({ error: 'ບໍ່ມີສິດດໍາເນີນການ' }, { status: 401 });
    }

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    
    if (decoded.role !== 'ADMIN') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດດໍາເນີນການ' }, { status: 403 });
    }

    const productId = parseInt(params.id);
    
    if (isNaN(productId)) {
      return NextResponse.json({ error: 'Invalid product ID' }, { status: 400 });
    }

    const body = await request.json();
    const { name, description, category, price, stock, images } = body;

    // Update product in MySQL database
    try {
      const updatedProduct = await prisma.product.update({
        where: { id: productId },
        data: {
          name: name,
          description: description,
          category: category,
          price: parseFloat(price.toString()),
          stock_quantity: parseInt(stock.toString()),
          image_url: images && images.length > 0 ? images[0] : null,
          updated_at: new Date()
        }
      });

      // Transform response to match frontend expectations
      const product = {
        id: updatedProduct.id.toString(),
        name: updatedProduct.name,
        title: updatedProduct.name,
        description: updatedProduct.description || '',
        price: Number(updatedProduct.price),
        originalPrice: Number(updatedProduct.price),
        currency: 'LAK',
        category: updatedProduct.category || '',
        thumbnail: updatedProduct.image_url || '/images/placeholder.jpg',
        images: updatedProduct.image_url ? [updatedProduct.image_url] : [],
        stock: updatedProduct.stock_quantity,
        isActive: updatedProduct.is_active,
        status: updatedProduct.is_active ? 'active' : 'inactive',
        createdAt: updatedProduct.created_at.toISOString(),
        updatedAt: updatedProduct.updated_at.toISOString(),
      };

      return NextResponse.json(product);

    } catch (dbError) {
      console.error('Database error updating product:', dbError);
      return NextResponse.json(
        { error: 'ไม่สามารถอัปเดตสินค้าได้' },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('Error updating product:', error);
    return NextResponse.json(
      { error: 'ไม่สามารถอัปเดตสินค้าได้' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');
    
    if (!token) {
      return NextResponse.json({ error: 'ບໍ່ມີສິດດໍາເນີນການ' }, { status: 401 });
    }

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    
    if (decoded.role !== 'ADMIN') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດດໍາເນີນການ' }, { status: 403 });
    }

    const productId = parseInt(params.id);
    
    if (isNaN(productId)) {
      return NextResponse.json({ error: 'Invalid product ID' }, { status: 400 });
    }

    // Check if product exists
    const existingProduct = await prisma.product.findFirst({
      where: { id: productId }
    });

    if (!existingProduct) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // Soft delete by setting is_active to false
    await prisma.product.update({
      where: { id: productId },
      data: {
        is_active: false,
        updated_at: new Date()
      }
    });

    return NextResponse.json({ 
      success: true, 
      message: 'ລົບສິນຄ້າເຮັດສຳເລັດແລ້ວ',
      deletedId: productId 
    });

  } catch (error) {
    console.error('Error deleting product:', error);
    return NextResponse.json(
      { error: 'ບໍ່ສາມາດລົບສິນຄ້າໄດ້' },
      { status: 500 }
    );
  }
}
