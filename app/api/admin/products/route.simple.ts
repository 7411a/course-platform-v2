import { NextRequest, NextResponse } from 'next/server';
import { productionDb } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';

export async function GET(request: NextRequest) {
  try {
    // Enhanced authentication check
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

    // Simple products fetch
    const products = await productionDb.readData('products', []);
    
    return NextResponse.json({
      products: products || [],
      pagination: { total: products?.length || 0, page: 1, limit: 10, totalPages: 1 }
    });

  } catch (error) {
    console.error('Products API Error:', error);
    return NextResponse.json({ 
      error: 'Failed to fetch products',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    // Enhanced authentication check
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');
    
    if (!token) {
      return NextResponse.json({ error: 'ບໍ່ມີສິດອ່ານຂໍ້ມູນ' }, { status: 401 });
    }

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    
    if (decoded.role !== 'ADMIN') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດດໍາເນີນການ' }, { status: 403 });
    }

    const body = await request.json();
    const { name, description, category, price, stock, images, tags, status, featured } = body;
    
    // Create simple product
    const products = await productionDb.readData('products', []);
    
    const newProduct = {
      id: productionDb.generateId(),
      name: name || 'Unnamed Product',
      description: description || '',
      category: category || 'General',
      price: parseFloat(price) || 0,
      stock: parseInt(stock) || 0,
      images: Array.isArray(images) ? images : [],
      tags: Array.isArray(tags) ? tags : [],
      status: status || 'ACTIVE',
      featured: Boolean(featured),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    const updatedProducts = [...products, newProduct];
    await productionDb.writeData('products', updatedProducts);
    
    return NextResponse.json({ 
      success: true, 
      product: newProduct,
      message: 'Product created successfully'
    });

  } catch (error) {
    console.error('Create Product Error:', error);
    return NextResponse.json({ 
      error: 'Failed to create product',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
