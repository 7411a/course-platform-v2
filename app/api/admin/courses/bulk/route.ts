import { NextRequest, NextResponse } from 'next/server';
import { productionDb, User, Course } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';

// Function to verify admin token
async function verifyAdminToken(request: NextRequest): Promise<User | null> {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }

    const token = authHeader.substring(7);
    
    // For development - accept mock admin tokens
    if (token.startsWith('admin-jwt-token-')) {
      return { id: '', role: 'ADMIN' } as User;
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret') as any;
    const users = await productionDb.readData<User[]>('users', []);
    const user = users.find(u => String(u.id) === String(decoded.userId) && u.role === 'ADMIN');
    
    return user || null;
  } catch (error) {
    return null;
  }
}

// POST: Bulk operations on courses (activate, deactivate, delete, update categories)
export async function POST(request: NextRequest) {
  try {
    const admin = await verifyAdminToken(request);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { 
      action, // 'activate', 'deactivate', 'delete', 'update_category', 'update_instructor'
      courseIds,
      newCategory,
      newInstructor,
      newPrice,
      newCurrency
    } = await request.json();

    if (!action || !courseIds || !Array.isArray(courseIds) || courseIds.length === 0) {
      return NextResponse.json(
        { error: 'ຕ້ອງລະບຸການດຳເນີນການແລະລາຍການຄອດ' },
        { status: 400 }
      );
    }

    const courses = await productionDb.readData<Course[]>('courses', []);
    let updatedCount = 0;
    const results: Array<{ courseId: string; status: 'success' | 'error'; message?: string }> = [];

    for (const courseId of courseIds) {
      const courseIndex = courses.findIndex(c => c.id === courseId);
      
      if (courseIndex === -1) {
        results.push({ 
          courseId, 
          status: 'error', 
          message: 'ບໍ່ພົບຄອດ' 
        });
        continue;
      }

      try {
        switch (action) {
          case 'activate':
            courses[courseIndex].isActive = true;
            updatedCount++;
            break;
            
          case 'deactivate':
            courses[courseIndex].isActive = false;
            updatedCount++;
            break;
            
          case 'delete':
            // Also remove from enrollments and orders
            const enrollments = await productionDb.readData<any[]>('enrollments', []);
            const orders = await productionDb.readData<any[]>('orders', []);
            
            const filteredEnrollments = enrollments.filter(e => e.courseId !== courseId);
            const filteredOrders = orders.filter(o => o.courseId !== courseId);
            
            await productionDb.writeData('enrollments', filteredEnrollments);
            await productionDb.writeData('orders', filteredOrders);
            
            courses.splice(courseIndex, 1);
            updatedCount++;
            break;
            
          case 'update_category':
            if (newCategory) {
              courses[courseIndex].category = newCategory;
              updatedCount++;
            }
            break;
            
          case 'update_instructor':
            if (newInstructor) {
              courses[courseIndex].instructorId = newInstructor;
              updatedCount++;
            }
            break;

          case 'update_price':
            if (newPrice !== undefined) {
              courses[courseIndex].price = newPrice;
              updatedCount++;
            }
            break;
            
          default:
            results.push({ 
              courseId, 
              status: 'error', 
              message: 'ການດຳເນີນການບໍ່ຖືກຕ້ອງ' 
            });
            continue;
        }

        // Update timestamp
        if (action !== 'delete') {
          courses[courseIndex].updatedAt = new Date().toISOString();
        }

        results.push({ 
          courseId, 
          status: 'success' 
        });

      } catch (error) {
        results.push({ 
          courseId, 
          status: 'error', 
          message: error instanceof Error ? error.message : 'ເກີດຂໍ້ຜິດພາດ' 
        });
      }
    }

    // Save updated courses
    await productionDb.writeData('courses', courses);

    return NextResponse.json({
      success: true,
      message: `ດຳເນີນການສຳເລັດ ${updatedCount} ຄອຣສ`,
      results,
      summary: {
        total: courseIds.length,
        success: results.filter(r => r.status === 'success').length,
        failed: results.filter(r => r.status === 'error').length
      }
    });

  } catch (error) {
    console.error('Error in bulk course operations:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການດຳເນີນການ' },
      { status: 500 }
    );
  }
}

// PUT: Duplicate courses
export async function PUT(request: NextRequest) {
  try {
    const admin = await verifyAdminToken(request);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { courseIds, newTitleSuffix = ' (ສຳເນົາ)' } = await request.json();

    if (!courseIds || !Array.isArray(courseIds) || courseIds.length === 0) {
      return NextResponse.json(
        { error: 'ຕ້ອງລະບຸລາຍການຄອຣສ' },
        { status: 400 }
      );
    }

    const courses = await productionDb.readData<Course[]>('courses', []);
    const newCourses: Course[] = [];
    const results: Array<{ originalId: string; newId?: string; status: 'success' | 'error'; message?: string }> = [];

    for (const courseId of courseIds) {
      const originalCourse = courses.find(c => c.id === courseId);
      
      if (!originalCourse) {
        results.push({
          originalId: courseId,
          status: 'error',
          message: 'ບໍ່ພົບຄອຣສຕົ້ນສະບັບ'
        });
        continue;
      }

      try {
        const newId = `course_${Date.now()}_${Math.random().toString(36).substring(7)}`;
        const duplicatedCourse: Course = {
          ...originalCourse,
          id: newId,
          title: originalCourse.title + newTitleSuffix,
          isActive: false, // Start as inactive
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };

        newCourses.push(duplicatedCourse);
        results.push({
          originalId: courseId,
          newId: newId,
          status: 'success'
        });

      } catch (error) {
        results.push({
          originalId: courseId,
          status: 'error',
          message: error instanceof Error ? error.message : 'ເກີດຂໍ້ຜິດພາດ'
        });
      }
    }

    // Add new courses to database
    if (newCourses.length > 0) {
      courses.push(...newCourses);
      await productionDb.writeData('courses', courses);
    }

    return NextResponse.json({
      success: true,
      message: `ສຳເນົາຄອຣສສຳເລັດ ${newCourses.length} ຄອຣສ`,
      results,
      newCourses: newCourses.map(c => ({ id: c.id, title: c.title }))
    });

  } catch (error) {
    console.error('Error duplicating courses:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການສຳເນົາຄອຣສ' },
      { status: 500 }
    );
  }
}

// PATCH: Import/Export courses
export async function PATCH(request: NextRequest) {
  try {
    const admin = await verifyAdminToken(request);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { action, data } = await request.json(); // action: 'export' | 'import'

    if (action === 'export') {
      const { courseIds = [] } = data || {};
      const courses = await productionDb.readData<Course[]>('courses', []);
      
      let exportCourses = courses;
      if (courseIds.length > 0) {
        exportCourses = courses.filter(c => courseIds.includes(c.id));
      }

      // Clean up sensitive data for export
      const cleanedCourses = exportCourses.map(course => ({
        ...course,
        id: undefined, // Remove IDs for fresh import
        createdAt: undefined,
        updatedAt: undefined,
        enrollmentCount: 0
      }));

      return NextResponse.json({
        success: true,
        export: {
          version: '1.0',
          exportDate: new Date().toISOString(),
          coursesCount: cleanedCourses.length,
          courses: cleanedCourses
        }
      });

    } else if (action === 'import') {
      const { courses: importCourses, overwriteExisting = false } = data || {};
      
      if (!importCourses || !Array.isArray(importCourses)) {
        return NextResponse.json(
          { error: 'ຂໍ້ມູນຄອຣສສຳລັບນຳເຂົ້າບໍ່ຖືກຕ້ອງ' },
          { status: 400 }
        );
      }

      const existingCourses = await productionDb.readData<Course[]>('courses', []);
      const results: Array<{ title: string; status: 'success' | 'error' | 'skipped'; message?: string }> = [];
      let newCourses: Course[] = [];

      for (const importCourse of importCourses) {
        try {
          // Check if course already exists by title
          const existingCourse = existingCourses.find(c => 
            c.title === importCourse.title
          );

          if (existingCourse && !overwriteExisting) {
            results.push({
              title: importCourse.title,
              status: 'skipped',
              message: 'ຄອຣສມີຢູ່ແລ້ວ'
            });
            continue;
          }

          const newId = `course_${Date.now()}_${Math.random().toString(36).substring(7)}`;
          const newCourse: Course = {
            ...importCourse,
            id: newId,
            isActive: importCourse.isActive ?? true,
            enrollmentCount: 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };

          if (existingCourse && overwriteExisting) {
            // Update existing course
            const courseIndex = existingCourses.findIndex(c => c.id === existingCourse.id);
            existingCourses[courseIndex] = { ...newCourse, id: existingCourse.id };
            results.push({
              title: importCourse.title,
              status: 'success',
              message: 'ອັບເດດຄອຣສທີ່ມີຢູ່'
            });
          } else {
            // Add new course
            newCourses.push(newCourse);
            results.push({
              title: importCourse.title,
              status: 'success'
            });
          }

        } catch (error) {
          results.push({
            title: importCourse.title || 'Unknown',
            status: 'error',
            message: error instanceof Error ? error.message : 'ເກີດຂໍ້ຜິດພາດ'
          });
        }
      }

      // Save to database
      if (newCourses.length > 0) {
        existingCourses.push(...newCourses);
      }
      await productionDb.writeData('courses', existingCourses);

      const successCount = results.filter(r => r.status === 'success').length;
      const skippedCount = results.filter(r => r.status === 'skipped').length;
      const errorCount = results.filter(r => r.status === 'error').length;

      return NextResponse.json({
        success: true,
        message: `ນຳເຂົ້າສຳເລັດ: ${successCount} ຄອຣສ, ຂ້າມ: ${skippedCount} ຄອຣສ, ຂໍ້ຜິດພາດ: ${errorCount} ຄອຣສ`,
        results,
        summary: {
          total: importCourses.length,
          success: successCount,
          skipped: skippedCount,
          failed: errorCount
        }
      });

    } else {
      return NextResponse.json(
        { error: 'ການດຳເນີນການບໍ່ຖືກຕ້ອງ' },
        { status: 400 }
      );
    }

  } catch (error) {
    console.error('Error in import/export operation:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການນຳເຂົ້າ/ສົ່ງອອກຂໍ້ມູນ' },
      { status: 500 }
    );
  }
}
