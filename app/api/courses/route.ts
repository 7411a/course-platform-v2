import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '12');
    const category = searchParams.get('category');
    const level = searchParams.get('level');
    const search = searchParams.get('search');
    const featured = searchParams.get('featured');

    // Build where condition
    const where: any = {
      is_published: true,
    };

    if (level && level !== 'all') {
      where.level = level;
    }

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } }
      ];
    }

    if (featured === 'true') {
      where.is_featured = true;
    }

    // Get total count
    const totalCount = await prisma.course.count({ where });

    // Get courses with pagination
    const courses = await prisma.course.findMany({
      where,
      orderBy: [
        { is_featured: 'desc' },
        { created_at: 'desc' }
      ],
      take: limit,
      skip: (page - 1) * limit,
      select: {
        id: true,
        title: true,
        description: true,
        short_description: true,
        price: true,
        original_price: true,
        currency: true,
        level: true,
        duration_hours: true,
        thumbnail: true,
        is_published: true,
        is_featured: true,
        created_at: true,
      }
    });

    const totalPages = Math.ceil(totalCount / limit);

    return NextResponse.json({
      success: true,
      courses: courses || [],
      pagination: {
        currentPage: page,
        totalPages,
        totalItems: totalCount,
        itemsPerPage: limit,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1
      }
    });

  } catch (error) {
    console.error('Error fetching courses:', error);
    
    return NextResponse.json({
      success: false,
      error: 'ເກີດຂໍ້ຜິດພາດໃນການດຶງຂໍ້ມູນຄອສ',
      courses: [],
      pagination: {
        currentPage: 1,
        totalPages: 0,
        totalItems: 0,
        itemsPerPage: 12,
        hasNextPage: false,
        hasPreviousPage: false
      }
    }, { status: 500 });
  }
}
