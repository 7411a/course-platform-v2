import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '12');
    const category = searchParams.get('category');
    const search = searchParams.get('search');
    const sortBy = searchParams.get('sortBy') || 'created_at';
    const sortOrder = searchParams.get('sortOrder') || 'desc';

    const skip = (page - 1) * limit;

    // Build where conditions
    const where: any = {
      is_active: true
    };

    if (category && category !== 'all') {
      where.category = { contains: category, mode: 'insensitive' };
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ];
    }

    // Get products from database
    const [rawProducts, totalCount] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          [sortBy]: sortOrder
        }
      }),
      prisma.product.count({ where })
    ]);

    // Transform products to match frontend expectations
    const products = rawProducts.map(product => ({
      id: product.id.toString(),
      name: product.name,
      title: product.name, // Map name to title for compatibility
      description: product.description || '',
      price: Number(product.price),
      originalPrice: Number(product.price),
      currency: 'LAK',
      category: product.category || '',
      level: 'beginner',
      thumbnail: product.image_url || '/images/placeholder.jpg',
      images: product.image_url ? [product.image_url] : [],
      isActive: product.is_active,
      isFeatured: false,
      status: product.is_active ? 'active' : 'inactive',
      createdAt: product.created_at.toISOString(),
      updatedAt: product.updated_at.toISOString(),
    }));

    // Calculate pagination
    const totalPages = Math.ceil(totalCount / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    return NextResponse.json({
      success: true,
      products,
      pagination: {
        currentPage: page,
        totalPages,
        totalCount,
        hasNextPage,
        hasPrevPage,
        limit
      }
    });

  } catch (error) {
    console.error('Error fetching products:', error);
    return NextResponse.json(
      { error: 'ไม่สามารถดึงข้อมูลสินค้าได้' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const product = await prisma.product.create({
      data: {
        name: body.name,
        description: body.description,
        price: parseFloat(body.price),
        category: body.category,
        image_url: body.image_url,
        stock_quantity: parseInt(body.stock_quantity || '0'),
        is_active: body.is_active !== false
      }
    });

    return NextResponse.json(product, { status: 201 });

  } catch (error) {
    console.error('Error creating product:', error);
    return NextResponse.json(
      { error: 'ไม่สามารถสร้างสินค้าได้' },
      { status: 500 }
    );
  }
}
