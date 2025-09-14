import { NextRequest, NextResponse } from 'next/server';
import { productionDb } from '@/lib/productionDb';
import { prisma } from '@/lib/prisma';
import jwt from 'jsonwebtoken';

export async function GET(request: NextRequest) {
  try {
    // Enhanced authentication check
    let isAuthenticated = false;
    
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');
    
    // Accept only valid JWT tokens
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
        if (decoded.role === 'admin' || decoded.role === 'ADMIN') {
          isAuthenticated = true;
        }
      } catch (error) {
        // Invalid token
      }
    }
    
    // In development, allow all requests
    if (!isAuthenticated && process.env.NODE_ENV !== 'production') {
      isAuthenticated = true;
    }

    if (!isAuthenticated) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Fetch products from MySQL database
    let products = [];
    try {
      const dbProducts = await prisma.$queryRaw`
        SELECT id, name, description, price, compare_price, category, 
               image_url as images, stock_quantity as stock, weight,
               is_active as status, created_at, updated_at
        FROM products 
        WHERE is_active = 1
        ORDER BY created_at DESC
      `;
      
      // Transform the data to match frontend format
      products = (dbProducts as any[]).map(product => ({
        id: product.id.toString(),
        name: product.name,
        description: product.description,
        price: parseFloat(product.price),
        comparePrice: product.compare_price ? parseFloat(product.compare_price) : null,
        category: product.category || 'General',
        images: product.images ? [product.images] : [],
        stock: product.stock || 0,
        weight: product.weight ? parseFloat(product.weight) : 0,
        status: product.status ? 'ACTIVE' : 'INACTIVE',
        createdAt: product.created_at,
        updatedAt: product.updated_at
      }));
    } catch (dbError) {
      console.warn('Database read error, using fallback:', dbError);
      // Fallback to productionDb
      products = await productionDb.readData('products', []);
    }
    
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
    let isAuthenticated = false;
    
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');
    
    // Accept only valid JWT tokens
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
        if (decoded.role === 'admin' || decoded.role === 'ADMIN') {
          isAuthenticated = true;
        }
      } catch (error) {
        // Invalid token
      }
    }
    
    // In development, allow all requests
    if (!isAuthenticated && process.env.NODE_ENV !== 'production') {
      isAuthenticated = true;
    }

    if (!isAuthenticated) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, description, category, price, stock, images, tags, status, featured } = body;
    
    // Save product to MySQL database
    try {
      const result = await prisma.$queryRaw`
        INSERT INTO products (name, description, price, compare_price, category, image_url, stock_quantity, weight, is_active)
        VALUES (${name || 'Unnamed Product'}, ${description || ''}, ${parseFloat(price) || 0}, ${parseFloat(price) * 1.2 || 0}, 
                ${category || 'General'}, ${Array.isArray(images) && images.length > 0 ? images[0] : ''}, 
                ${parseInt(stock) || 0}, ${0.5}, ${status === 'ACTIVE' ? 1 : 1})
      `;
      
      // Get the newly created product
      const newProduct = await prisma.$queryRaw`
        SELECT id, name, description, price, compare_price, category, 
               image_url as images, stock_quantity as stock, weight,
               is_active as status, created_at, updated_at
        FROM products 
        WHERE id = LAST_INSERT_ID()
      `;
      
      const product = (newProduct as any[])[0];
      const formattedProduct = {
        id: product.id.toString(),
        name: product.name,
        description: product.description,
        price: parseFloat(product.price),
        comparePrice: product.compare_price ? parseFloat(product.compare_price) : null,
        category: product.category || 'General',
        images: product.images ? [product.images] : [],
        stock: product.stock || 0,
        weight: product.weight ? parseFloat(product.weight) : 0,
        status: product.status ? 'ACTIVE' : 'INACTIVE',
        createdAt: product.created_at,
        updatedAt: product.updated_at
      };
      
      return NextResponse.json({ 
        success: true, 
        product: formattedProduct,
        message: 'Product created successfully'
      });
      
    } catch (dbError) {
      console.error('Database write error:', dbError);
      
      // Fallback to productionDb
      let products = [];
      try {
        products = await productionDb.readData('products', []);
      } catch (readError) {
        console.warn('Database read error, using empty array:', readError);
        products = [];
      }
      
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
      
      try {
        await productionDb.writeData('products', updatedProducts);
      } catch (writeError) {
        console.error('Fallback database write error:', writeError);
        return NextResponse.json({ 
          error: 'Failed to save product',
          details: 'Database write operation failed'
        }, { status: 500 });
      }
      
      return NextResponse.json({ 
        success: true, 
        product: newProduct,
        message: 'Product created successfully (fallback)'
      });
    }
    
  } catch (error) {
    console.error('Create Product Error:', error);
    return NextResponse.json({ 
      error: 'Failed to create product',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
