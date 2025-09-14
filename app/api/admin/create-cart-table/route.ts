import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST() {
  try {
    console.log('Creating cart_items table...');
    
    // Create cart_items table using raw SQL
    await prisma.$executeRaw`
      CREATE TABLE IF NOT EXISTS cart_items (
        id VARCHAR(36) PRIMARY KEY NOT NULL,
        user_id VARCHAR(255) NOT NULL,
        product_id VARCHAR(255) NOT NULL,
        quantity INT DEFAULT 1 NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_user_id (user_id),
        INDEX idx_product_id (product_id),
        UNIQUE KEY unique_user_product (user_id, product_id)
      )
    `;
    
    console.log('✅ Created cart_items table');
    
    // Insert test data
    await prisma.$executeRaw`
      INSERT IGNORE INTO cart_items (id, user_id, product_id, quantity, created_at) VALUES
      ('cart-item-1', '', '1', 2, NOW()),
      ('cart-item-2', '', '2', 1, NOW()),
      ('cart-item-3', '', '1', 3, NOW())
    `;
    
    console.log('✅ Inserted test cart data');
    
    // Verify data
    const rows = await prisma.$queryRaw`SELECT * FROM cart_items`;
    console.log('Cart items in database:', rows);
    
    return NextResponse.json({
      success: true,
      message: 'Cart items table created successfully',
      data: rows
    });
    
  } catch (error) {
    console.error('❌ Error creating cart_items table:', error);
    return NextResponse.json({
      error: 'Failed to create cart_items table',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
