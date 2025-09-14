import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: paramId } = await params;
    const id = parseInt(paramId);
    
    if (isNaN(id)) {
      return NextResponse.json(
        { success: false, error: 'ID ຄອນບໍ່ຖືກຕ້ອງ' },
        { status: 400 }
      );
    }

    // Get course from database
    const course = await prisma.course.findUnique({
      where: {
        id: id,
        is_published: true
      }
    });

    if (!course) {
      return NextResponse.json(
        { success: false, error: 'ບໍ່ພົບຄອນທີ່ຕ້ອງການ' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      course
    });

  } catch (error) {
    console.error('Error fetching course:', error);
    
    return NextResponse.json({
      success: false,
      error: 'ເກີດຂໍ້ຜິດພາດໃນການດຶງຂໍ້ມູນຄອນ'
    }, { status: 500 });
  }
}

// PUT method for updating courses
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: paramId } = await params;
    const id = parseInt(paramId);
    const updateData = await request.json();
    
    if (isNaN(id)) {
      return NextResponse.json(
        { success: false, error: 'ID ຄອນບໍ່ຖືກຕ້ອງ' },
        { status: 400 }
      );
    }

    // Update course in database
    const updatedCourse = await prisma.course.update({
      where: { id },
      data: {
        title: updateData.title,
        description: updateData.description,
        short_description: updateData.shortDescription,
        price: updateData.price ? Number(updateData.price) : undefined,
        original_price: updateData.originalPrice ? Number(updateData.originalPrice) : undefined,
        currency: updateData.currency,
        level: updateData.level ? updateData.level.toLowerCase() : undefined,
        duration_hours: updateData.duration ? Number(updateData.duration) : undefined,
        instructor_id: updateData.instructorId ? parseInt(updateData.instructorId) : undefined,
        category_id: updateData.categoryId ? parseInt(updateData.categoryId) : undefined,
        thumbnail: updateData.thumbnail,
        language: updateData.language,
        requirements: updateData.requirements,
        what_you_learn: updateData.whatYouLearn,
        is_published: updateData.isPublished,
        is_featured: updateData.isFeatured
      }
    });

    return NextResponse.json({
      success: true,
      course: updatedCourse,
      message: 'ອັບເດດຄອນສໍາເລັດ'
    });

  } catch (error) {
    console.error('Error updating course:', error);
    return NextResponse.json(
      { success: false, error: 'ເກີດຂໍ້ຜິດພາດໃນການອັບເດດຄອນ' },
      { status: 500 }
    );
  }
}

// DELETE method for deleting courses
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: paramId } = await params;
    const id = parseInt(paramId);
    
    if (isNaN(id)) {
      return NextResponse.json(
        { success: false, error: 'ID ຄອນບໍ່ຖືກຕ້ອງ' },
        { status: 400 }
      );
    }

    // Soft delete: set is_published to false instead of actual deletion
    await prisma.course.update({
      where: { id },
      data: {
        is_published: false
      }
    });

    return NextResponse.json({
      success: true,
      message: 'ລຶບຄອນສໍາເລັດ'
    });

  } catch (error) {
    console.error('Error deleting course:', error);
    return NextResponse.json(
      { success: false, error: 'ເກີດຂໍ້ຜິດພາດໃນການລຶບຄອນ' },
      { status: 500 }
    );
  }
}
