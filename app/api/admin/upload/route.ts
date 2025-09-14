import { NextRequest, NextResponse } from 'next/server';
import { productionDb, User, Course } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';
import fs from 'fs';
import path from 'path';

// Function to verify admin token
async function verifyAdminToken(request: NextRequest): Promise<User | null> {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }

    const token = authHeader.substring(7);

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret') as any;
    const users = await productionDb.readData<User[]>('users', []);
    const user = users.find(u => String(u.id) === String(decoded.userId) && u.role === 'ADMIN');
    
    return user || null;
  } catch (error) {
    return null;
  }
}

// Ensure upload directories exist
function ensureUploadDirectories() {
  const baseDir = path.join(process.cwd(), 'public', 'uploads');
  const dirs = ['courses', 'lessons', 'thumbnails', 'videos', 'documents'];
  
  dirs.forEach(dir => {
    const fullPath = path.join(baseDir, dir);
    if (!fs.existsSync(fullPath)) {
      fs.mkdirSync(fullPath, { recursive: true });
    }
  });
}

// POST: Upload course content (video, documents, images)
export async function POST(request: NextRequest) {
  try {
    const admin = await verifyAdminToken(request);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    ensureUploadDirectories();

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const contentType = formData.get('contentType') as string; // 'video', 'document', 'thumbnail', 'image'
    const courseId = formData.get('courseId') as string;
    const lessonId = formData.get('lessonId') as string;
    const title = formData.get('title') as string || file?.name;

    if (!file) {
      return NextResponse.json(
        { error: 'ຕ້ອງອັບໂຫຼດໄຟລ໌' },
        { status: 400 }
      );
    }

    if (!contentType) {
      return NextResponse.json(
        { error: 'ຕ້ອງລະບຸປະເພດເນື້ອຫາ' },
        { status: 400 }
      );
    }

    // File size limits (in bytes)
    const sizeLimits = {
      video: 500 * 1024 * 1024, // 500MB
      document: 50 * 1024 * 1024, // 50MB
      thumbnail: 5 * 1024 * 1024, // 5MB
      image: 10 * 1024 * 1024 // 10MB
    };

    if (file.size > sizeLimits[contentType as keyof typeof sizeLimits]) {
      return NextResponse.json(
        { error: `ໄຟລ໌ໃຫຍ່ເກີນໄປ ສຳລັບ ${contentType}` },
        { status: 400 }
      );
    }

    // File type validation
    const allowedTypes = {
      video: ['video/mp4', 'video/avi', 'video/mov', 'video/wmv'],
      document: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
      thumbnail: ['image/jpeg', 'image/png', 'image/webp'],
      image: ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    };

    if (!allowedTypes[contentType as keyof typeof allowedTypes]?.includes(file.type)) {
      return NextResponse.json(
        { error: `ປະເພດໄຟລ໌ບໍ່ຮອງຮັບສຳລັບ ${contentType}` },
        { status: 400 }
      );
    }

    // Generate unique filename
    const timestamp = Date.now();
    const fileExtension = path.extname(file.name);
    const filename = `${contentType}_${timestamp}_${Math.random().toString(36).substring(7)}${fileExtension}`;
    
    // Determine upload directory
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', contentType + 's');
    const filePath = path.join(uploadDir, filename);

    // Save file
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    fs.writeFileSync(filePath, buffer);

    // Create file record
    const fileRecord = {
      id: `file_${timestamp}_${Math.random().toString(36).substring(7)}`,
      filename: filename,
      originalName: file.name,
      title: title,
      contentType: contentType,
      mimeType: file.type,
      size: file.size,
      url: `/uploads/${contentType}s/${filename}`,
      courseId: courseId || null,
      lessonId: lessonId || null,
      uploadedBy: admin.id,
      uploadedAt: new Date().toISOString()
    };

    // Save to database (create files.json if doesn't exist)
    const files = await productionDb.readData<any[]>('files', []);
    files.push(fileRecord);
    await productionDb.writeData('files', files);

    // If it's a course thumbnail, update course record
    if (contentType === 'thumbnail' && courseId) {
      const courses = await productionDb.readData<Course[]>('courses', []);
      const courseIndex = courses.findIndex(c => c.id === courseId);
      if (courseIndex !== -1) {
        courses[courseIndex].thumbnail = fileRecord.url;
        await productionDb.writeData('courses', courses);
      }
    }

    // If it's lesson content, update lesson record
    if (lessonId && (contentType === 'video' || contentType === 'document')) {
      const lessons = await productionDb.readData<any[]>('lessons', []);
      const lessonIndex = lessons.findIndex(l => l.id === lessonId);
      if (lessonIndex !== -1) {
        if (contentType === 'video') {
          lessons[lessonIndex].videoUrl = fileRecord.url;
        } else if (contentType === 'document') {
          if (!lessons[lessonIndex].resources) {
            lessons[lessonIndex].resources = [];
          }
          lessons[lessonIndex].resources!.push({
            title: title,
            url: fileRecord.url,
            type: contentType
          });
        }
        await productionDb.writeData('lessons', lessons);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'ອັບໂຫຼດໄຟລ໌ສຳເລັດ',
      file: fileRecord
    });

  } catch (error) {
    console.error('Error uploading content:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການອັບໂຫຼດໄຟລ໌' },
      { status: 500 }
    );
  }
}

// GET: List uploaded files with filtering
export async function GET(request: NextRequest) {
  try {
    const admin = await verifyAdminToken(request);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const contentType = searchParams.get('contentType');
    const courseId = searchParams.get('courseId');
    const lessonId = searchParams.get('lessonId');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    let files = await productionDb.readData<any[]>('files', []);

    // Apply filters
    if (contentType) {
      files = files.filter(f => f.contentType === contentType);
    }
    if (courseId) {
      files = files.filter(f => f.courseId === courseId);
    }
    if (lessonId) {
      files = files.filter(f => f.lessonId === lessonId);
    }

    // Sort by upload date (newest first)
    files.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());

    // Pagination
    const total = files.length;
    const totalPages = Math.ceil(total / limit);
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedFiles = files.slice(startIndex, endIndex);

    return NextResponse.json({
      files: paginatedFiles,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    });

  } catch (error) {
    console.error('Error fetching files:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການດຶງຂໍ້ມູນໄຟລ໌' },
      { status: 500 }
    );
  }
}

// DELETE: Remove uploaded file
export async function DELETE(request: NextRequest) {
  try {
    const admin = await verifyAdminToken(request);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const fileId = searchParams.get('fileId');

    if (!fileId) {
      return NextResponse.json(
        { error: 'ຕ້ອງລະບຸ ID ໄຟລ໌' },
        { status: 400 }
      );
    }

    const files = await productionDb.readData<any[]>('files', []);
    const fileIndex = files.findIndex(f => f.id === fileId);

    if (fileIndex === -1) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບໄຟລ໌' },
        { status: 404 }
      );
    }

    const file = files[fileIndex];

    // Delete physical file
    const filePath = path.join(process.cwd(), 'public', file.url);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // Remove from database
    files.splice(fileIndex, 1);
    await productionDb.writeData('files', files);

    // Update related records
    if (file.contentType === 'thumbnail' && file.courseId) {
      const courses = await productionDb.readData<Course[]>('courses', []);
      const courseIndex = courses.findIndex(c => c.id === file.courseId);
      if (courseIndex !== -1) {
        courses[courseIndex].thumbnail = undefined;
        await productionDb.writeData('courses', courses);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'ລຶບໄຟລ໌ສຳເລັດ'
    });

  } catch (error) {
    console.error('Error deleting file:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການລຶບໄຟລ໌' },
      { status: 500 }
    );
  }
}
