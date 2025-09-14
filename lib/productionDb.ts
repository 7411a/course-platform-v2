import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { prisma } from './prisma';
import bcrypt from 'bcryptjs';

// Product interface for cart compatibility
export interface CartItem {
  id: string;
  productId: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
}

// Keep the existing interfaces for compatibility with current imports
export interface User {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'STUDENT' | 'INSTRUCTOR';
  password: string;
  phone?: string;
  address?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
  lastLoginAt?: string;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  price: number;
  priceTHB?: number; // Price in Thai Baht
  thumbnail?: string;
  category: string;
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  duration: number; // in minutes
  instructorId: string;
  isActive: boolean;
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  createdAt: string;
  updatedAt?: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  comparePrice?: number;
  images: string[];
  category: string;
  stock: number;
  weight?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
  _count?: {
    reviews: number;
  };
  reviews?: any[];
}

export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  progress: number; // 0-100
  completedAt?: string;
  enrolledAt: string;
}

export interface OrderItem {
  productId?: string;
  courseId?: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  userId: string;
  items?: OrderItem[];
  totalAmount: number;
  amount: number;
  currency: string;
  status: 'pending' | 'processing' | 'completed' | 'cancelled' | 'refunded';
  paymentMethod?: string;
  paymentId?: string;
  paymentSlip?: string;
  courseId?: string;
  orderType?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Settings {
  siteName?: string;
  siteDescription?: string;
  contactEmail?: string;
  supportEmail?: string;
  phone?: string;
  address?: string;
  siteUrl?: string;
  allowRegistration?: boolean;
  requireEmailVerification?: boolean;
  enableNotifications?: boolean;
  maintenanceMode?: boolean;
  paymentEnabled?: boolean;
  enableQRPayment?: boolean;
  enableStripe?: boolean;
  stripePublishableKey?: string;
  stripeSecretKey?: string;
  paymentInstructions?: string;
  qrCodeTHB?: string;
  qrCodeLAK?: string;
  bankNameTHB?: string;
  bankNameLAK?: string;
  bankAccountTHB?: string;
  bankAccountLAK?: string;
  exchangeRate?: number;
  emailProvider?: string;
  smtpHost?: string;
  smtpPort?: string;
  smtpUser?: string;
  smtpPassword?: string;
  adminEmails?: string[];
  logoImage?: string;
  faviconImage?: string;
  theme?: {
    primaryColor?: string;
    secondaryColor?: string;
    darkMode?: boolean;
  };
  emailTemplates?: {
    welcome?: string;
    orderConfirmation?: string;
    courseEnrollment?: string;
  };
}

class ProductionDatabase {
  
  // Generate unique ID
  generateId(): string {
    return crypto.randomBytes(16).toString('hex');
  }

  // Verify password 
  verifyPassword(plainPassword: string, hashedPassword: string): boolean {
    try {
      return bcrypt.compareSync(plainPassword, hashedPassword);
    } catch (error) {
      console.error('Password verification error:', error);
      return false;
    }
  }

  // Hash password
  hashPassword(password: string): string {
    return bcrypt.hashSync(password, 10);
  }

  // Ensure data directory exists (for file compatibility)
  async ensureDataDirectory(): Promise<void> {
    // This is now handled by the database, but keeping for compatibility
    return Promise.resolve();
  }

  async readData<T>(filename: string, defaultData: T): Promise<T> {
    try {
      const toIso = (d: any) => d ? new Date(d).toISOString() : undefined;
      
      switch(filename) {
        case 'users': {
          const rows = await prisma.$queryRaw`
            SELECT id, email, name, role, password, 
                   phone, is_active, created_at, updated_at
            FROM users
            WHERE is_active = 1
          ` as any[];
          
          const out: User[] = rows.map((u) => ({
            id: String(u.id),
            email: u.email,
            name: u.name || u.email,
            role: u.role === 'admin' ? 'ADMIN' : (u.role === 'instructor' ? 'INSTRUCTOR' : 'STUDENT'),
            password: u.password || '',
            phone: u.phone || undefined,
            isActive: Boolean(u.is_active),
            createdAt: toIso(u.created_at) || new Date().toISOString(),
            updatedAt: toIso(u.updated_at)
          }));
          
          return out as T;
        }
        
        case 'courses': {
          const rows = await prisma.$queryRaw`
            SELECT id, title, description, price, thumbnail, category_id, 
                   level, duration_hours, instructor_id, is_published,
                   created_at, updated_at
            FROM courses
          ` as any[];
          
          const out: Course[] = rows.map((c) => ({
            id: String(c.id),
            title: c.title,
            description: c.description,
            price: Number(c.price),
            thumbnail: c.thumbnail,
            category: c.category_id ? String(c.category_id) : undefined,
            level: c.level?.toUpperCase() || 'BEGINNER',
            duration: Number(c.duration_hours) || 0,
            instructorId: String(c.instructor_id),
            isActive: Boolean(c.is_published),
            status: c.is_published ? 'PUBLISHED' : 'DRAFT',
            createdAt: toIso(c.created_at) || new Date().toISOString(),
            updatedAt: toIso(c.updated_at)
          }));
          
          return out as T;
        }

        case 'products': {
          const rows = await prisma.$queryRaw`
            SELECT id, name, description, price, category, image_url,
                   stock_quantity, is_active, created_at, updated_at
            FROM products
            WHERE is_active = 1
          ` as any[];
          
          const out: Product[] = rows.map((p) => ({
            id: String(p.id),
            name: p.name,
            description: p.description,
            price: Number(p.price),
            comparePrice: undefined,
            images: p.image_url ? [p.image_url] : [],
            category: p.category,
            stock: Number(p.stock_quantity) || 0,
            weight: undefined,
            isActive: Boolean(p.is_active),
            createdAt: toIso(p.created_at) || new Date().toISOString(),
            updatedAt: toIso(p.updated_at),
            _count: { reviews: 0 },
            reviews: []
          }));
          
          return out as T;
        }
        
        case 'enrollments': {
          const rows = await prisma.$queryRaw`
            SELECT id, user_id, course_id, progress, completed_at, enrolled_at
            FROM enrollments
          ` as any[];
          
          const out: Enrollment[] = rows.map((e) => ({
            id: String(e.id),
            userId: String(e.user_id),
            courseId: String(e.course_id),
            progress: Number(e.progress) || 0,
            completedAt: toIso(e.completed_at),
            enrolledAt: toIso(e.enrolled_at) || new Date().toISOString()
          }));
          
          return out as T;
        }
        
        case 'orders': {
          const rows = await prisma.$queryRaw`
            SELECT id, user_id, total_amount, currency,
                   status, payment_method, payment_id, notes,
                   created_at, updated_at
            FROM orders
          ` as any[];
          
          const out: Order[] = rows.map((o) => ({
            id: String(o.id),
            userId: String(o.user_id),
            amount: Number(o.total_amount) || 0,
            totalAmount: Number(o.total_amount) || 0,
            currency: o.currency || 'LAK',
            status: o.status || 'pending',
            paymentMethod: o.payment_method,
            paymentId: o.payment_id,
            notes: o.notes,
            items: [], // Would need to join with order_items
            createdAt: toIso(o.created_at) || new Date().toISOString(),
            updatedAt: toIso(o.updated_at)
          }));
          
          return out as T;
        }

        case 'settings': {
          const rows = await prisma.$queryRaw`
            SELECT \`key\`, \`value\` FROM settings
          ` as any[];
          
          const settings: Settings = {};
          rows.forEach((row) => {
            try {
              const value = JSON.parse(row.value);
              (settings as any)[row.key] = value;
            } catch {
              (settings as any)[row.key] = row.value;
            }
          });
          
          return settings as T;
        }

        case 'printJobs': {
          const rows = await prisma.$queryRaw`
            SELECT id, order_id, customer_name, customer_phone, customer_email,
                   items, subtotal, tax, shipping, total, payment_method,
                   order_date, notes, status, created_at, printed_at
            FROM print_jobs
            ORDER BY created_at DESC
          ` as any[];
          
          const out = rows.map((row) => ({
            id: String(row.id),
            orderId: row.order_id,
            customerName: row.customer_name,
            customerPhone: row.customer_phone || undefined,
            customerEmail: row.customer_email || undefined,
            items: JSON.parse(row.items || '[]'),
            subtotal: Number(row.subtotal),
            tax: row.tax ? Number(row.tax) : undefined,
            shipping: row.shipping ? Number(row.shipping) : undefined,
            total: Number(row.total),
            paymentMethod: row.payment_method,
            orderDate: toIso(row.order_date) || new Date().toISOString(),
            notes: row.notes || undefined,
            status: row.status,
            createdAt: toIso(row.created_at) || new Date().toISOString(),
            printedAt: toIso(row.printed_at) || undefined
          }));
          
          return out as T;
        }

        case 'lessons': {
          const rows = await prisma.$queryRaw`
            SELECT id, course_id, title, content, video_url, duration,
                   sort_order, is_free, is_published, created_at, updated_at
            FROM lessons
            ORDER BY course_id, sort_order
          ` as any[];
          
          const out = rows.map((row) => ({
            id: String(row.id),
            courseId: String(row.course_id),
            title: row.title,
            content: row.content || undefined,
            videoUrl: row.video_url || undefined,
            durationMinutes: Number(row.duration) || 0,
            sortOrder: Number(row.sort_order) || 0,
            isFree: Boolean(row.is_free),
            isPublished: Boolean(row.is_published),
            createdAt: toIso(row.created_at) || new Date().toISOString(),
            updatedAt: toIso(row.updated_at)
          }));
          
          return out as T;
        }

        case 'cart': {
          // Use database storage for cart items
          try {
            // Try to create table if it doesn't exist
            try {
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
            } catch (createError) {
              // Table might already exist, continue
            }
            
            const rows = await prisma.$queryRaw`
              SELECT ci.id, ci.user_id, ci.product_id, ci.quantity,
                     ci.created_at, ci.updated_at
              FROM cart_items ci
              ORDER BY ci.created_at DESC
            ` as any[];
            
            const out = rows.map((row) => ({
              id: String(row.id),
              userId: String(row.user_id),
              productId: String(row.product_id),
              quantity: Number(row.quantity),
              createdAt: toIso(row.created_at) || new Date().toISOString(),
              updatedAt: toIso(row.updated_at) || new Date().toISOString()
            }));
            
            return out as T;
          } catch (error) {
            console.error('Cart database error, falling back to file:', error);
            // Fallback to file-based storage
            try {
              const fs = require('fs');
              const cartPath = path.join(process.cwd(), 'data', 'cart.json');
              
              if (fs.existsSync(cartPath)) {
                const cartData = fs.readFileSync(cartPath, 'utf8');
                const out = JSON.parse(cartData);
                return out as T;
              } else {
                const out: any[] = [];
                return out as T;
              }
            } catch (fileError) {
              console.error('Error reading cart file:', fileError);
              const out: any[] = [];
              return out as T;
            }
          }
        }
        
        case 'payment_methods': {
          try {
            // Try reading from file first for payment methods
            const fs = require('fs');
            const filePath = path.join(process.cwd(), 'data', 'payment_methods.json');
            
            if (fs.existsSync(filePath)) {
              const fileData = fs.readFileSync(filePath, 'utf8');
              const out = JSON.parse(fileData);
              return out as T;
            } else {
              // Create empty file if it doesn't exist
              const out: any[] = [];
              if (!fs.existsSync(path.dirname(filePath))) {
                fs.mkdirSync(path.dirname(filePath), { recursive: true });
              }
              fs.writeFileSync(filePath, JSON.stringify(out, null, 2));
              return out as T;
            }
          } catch (error) {
            console.error('Error reading payment_methods file:', error);
            const out: any[] = [];
            return out as T;
          }
        }
        
        default:
          throw new Error(`Unknown data type: ${filename}`);
      }
    } catch (error) {
      console.error(`❌ Database connection failed for ${filename}:`, error);
      throw error;
    }
  }

  async query(sql: string, params: any[] = []): Promise<any[]> {
    try {
      // Simple raw query execution
      const result = await prisma.$queryRawUnsafe(sql, ...params);
      return Array.isArray(result) ? result : [result];
    } catch (error) {
      console.error(`❌ Database query failed:`, error);
      throw error;
    }
  }

  async writeData<T>(filename: string, data: T): Promise<void> {
    try {
      switch (filename) {
        case 'users': {
          const users = data as User[];
          const newUser = users[users.length - 1]; // Get the newly added user
          
          await prisma.$executeRaw`
            INSERT INTO users (name, email, password, phone, role, is_active, created_at, updated_at)
            VALUES (${newUser.name}, ${newUser.email}, ${newUser.password}, ${newUser.phone || null}, ${newUser.role.toLowerCase()}, ${newUser.isActive}, NOW(), NOW())
          `;
          
          console.log(`✅ User created successfully: ${newUser.email}`);
          break;
        }
        
        case 'settings': {
          const settings = data as any;
          
          // ອັບເດດຫຼືເພີ່ມ settings ແຕ່ລະຕົວ
          for (const [key, value] of Object.entries(settings)) {
            const stringValue = typeof value === 'string' ? value : JSON.stringify(value);
            
            await prisma.$executeRaw`
              INSERT INTO settings (\`key\`, \`value\`, type)
              VALUES (${key}, ${stringValue}, 'string')
              ON DUPLICATE KEY UPDATE 
                \`value\` = VALUES(\`value\`),
                updated_at = NOW()
            `;
          }
          
          console.log(`✅ Settings updated successfully`);
          break;
        }
        
        case 'printJobs': {
          // ຮອງຮັບການຂຽນ print jobs (ສຳລັບອະນາຄົດ)
          console.log(`Write operation for ${filename} - using API endpoints instead`);
          break;
        }

        case 'payment_methods': {
          try {
            // Store payment methods in file-based storage
            const paymentMethods = data as any[];
            const fs = require('fs');
            const paymentMethodsPath = path.join(process.cwd(), 'data', 'payment_methods.json');
            
            // Ensure data directory exists
            const dataDir = path.dirname(paymentMethodsPath);
            if (!fs.existsSync(dataDir)) {
              fs.mkdirSync(dataDir, { recursive: true });
            }
            
            // Write payment methods data to file
            fs.writeFileSync(paymentMethodsPath, JSON.stringify(paymentMethods, null, 2));
            console.log(`✅ Payment methods saved successfully (${paymentMethods.length} items)`);
          } catch (error) {
            console.error('Error saving payment methods data:', error);
            throw error;
          }
          break;
        }

        case 'cart': {
          try {
            // Try to use database storage
            const cartItems = data as any[];
            
            // For now, still use file-based as backup
            const fs = require('fs');
            const cartPath = path.join(process.cwd(), 'data', 'cart.json');
            
            // Ensure data directory exists
            const dataDir = path.dirname(cartPath);
            if (!fs.existsSync(dataDir)) {
              fs.mkdirSync(dataDir, { recursive: true });
            }
            
            // Write cart data to file
            fs.writeFileSync(cartPath, JSON.stringify(cartItems, null, 2));
            console.log(`✅ Cart data saved successfully (${cartItems.length} items)`);
          } catch (error) {
            console.error('Error saving cart data:', error);
            throw error;
          }
          break;
        }
        
        default:
          console.log(`Write operation for ${filename} not implemented yet`);
      }
    } catch (error) {
      console.error(`❌ Write operation failed for ${filename}:`, error);
      throw error;
    }
  }

  async readSettings(): Promise<Settings> {
    try {
      const rows = await prisma.$queryRaw`
        SELECT \`key\`, \`value\` FROM settings
      ` as any[];
      
      const obj: any = {};
      for (const r of rows) {
        try {
          obj[r.key] = JSON.parse(r.value);
        } catch {
          obj[r.key] = r.value;
        }
      }
      
      // Set defaults for missing values
      if (typeof obj.enableQRPayment === 'undefined') obj.enableQRPayment = false;
      if (typeof obj.paymentEnabled === 'undefined') obj.paymentEnabled = false;
      if (!obj.siteName) obj.siteName = 'Course Platform';
      if (!obj.contactEmail) obj.contactEmail = 'admin@example.com';
      
      return obj as Settings;
    } catch (error) {
      console.warn(`Database connection failed for settings:`, error);
      // Return default settings
      return {
        siteName: 'Course Platform',
        siteDescription: 'Online Learning Platform',
        contactEmail: 'admin@example.com',
        paymentEnabled: false,
        enableQRPayment: false
      };
    }
  }

  async writeSettings(settings: Settings): Promise<void> {
    try {
      await this.writeData('settings', settings);
    } catch (error) {
      console.error(`❌ Failed to write settings:`, error);
      throw error;
    }
  }
}

export const productionDb = new ProductionDatabase();
