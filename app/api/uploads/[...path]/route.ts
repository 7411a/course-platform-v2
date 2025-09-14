import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const resolvedParams = await params;
    const filePath = resolvedParams.path.join('/');
    const fullPath = join(process.cwd(), 'public', 'uploads', filePath);

    // Check if file exists
    if (!existsSync(fullPath)) {
      console.log(`File not found: ${fullPath}`);
      return new NextResponse('File not found', { status: 404 });
    }

    // Check file size (limit to 10MB for images)
    const stats = await import('fs').then(fs => fs.promises.stat(fullPath));
    if (stats.size > 10 * 1024 * 1024) {
      console.log(`File too large: ${stats.size} bytes`);
      return new NextResponse('File too large', { status: 413 });
    }

    // Read the file
    const file = await readFile(fullPath);
    
    // Validate if it's actually an image
    if (file.length === 0) {
      console.log(`Empty file: ${fullPath}`);
      return new NextResponse('Empty file', { status: 404 });
    }

    // Validate file signature for images
    const isImage = (
      file[0] === 0x89 && file[1] === 0x50 && file[2] === 0x4E && file[3] === 0x47 || // PNG
      file[0] === 0xFF && file[1] === 0xD8 && file[2] === 0xFF || // JPEG
      file[0] === 0x52 && file[1] === 0x49 && file[2] === 0x46 && file[3] === 0x46 // WEBP
    );

    if (!isImage) {
      console.log(`Invalid image file: ${fullPath}`);
      return new NextResponse('Invalid image file', { status: 400 });
    }
    
    // Determine content type based on file extension
    const extension = filePath.split('.').pop()?.toLowerCase();
    let contentType = 'application/octet-stream';
    
    switch (extension) {
      case 'png':
        contentType = 'image/png';
        break;
      case 'jpg':
      case 'jpeg':
        contentType = 'image/jpeg';
        break;
      case 'webp':
        contentType = 'image/webp';
        break;
      case 'gif':
        contentType = 'image/gif';
        break;
      default:
        console.log(`Unsupported file type: ${extension}`);
        return new NextResponse('Unsupported file type', { status: 415 });
    }

    // Return the file with proper headers
    return new NextResponse(file as any, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400, immutable', // Cache for 24 hours
        'Content-Length': file.length.toString(),
        'ETag': `"${Date.now()}"`, // Simple ETag for caching
      },
    });

  } catch (error) {
    console.error('Error serving uploaded file:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
