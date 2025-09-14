// Global Type Definitions for Course Platform
// ======================================================================

// User Types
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

// Course Types
export interface Course {
  id: string;
  title: string;
  description: string;
  price: number;
  thumbnail?: string;
  category: string;
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  duration: number; // in minutes
  instructorId: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface Lesson {
  id: string;
  courseId: string;
  title: string;
  description?: string;
  videoUrl?: string | null;
  youtubeId?: string | null;
  videoType?: 'youtube' | 'upload' | 'embed' | null;
  content?: string | null;
  duration: number;
  order: number;
  isPreview?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  progress: number; // 0-100
  completedAt?: string;
  enrolledAt: string;
}

// Product Types (extending Course for shop functionality)
export interface Product extends Course {
  name: string;
  status: 'ACTIVE' | 'INACTIVE' | 'DRAFT';
  images?: string[];
  comparePrice?: number | null;
  stock?: number;
  sku?: string;
  brand?: string;
  tags?: string[];
  weight?: number | null;
  dimensions?: {
    width?: number;
    height?: number;
    depth?: number;
  };
  vendorId?: string;
  featured?: boolean;
  reviews?: ProductReview[];
  _count?: {
    reviews?: number;
  };
}

export interface ProductReview {
  id: string;
  userId: string;
  productId: string;
  rating: number;
  comment: string;
  user: { name: string };
  createdAt: string;
}

// Order Types
export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
}

export interface Order {
  id: string;
  userId: string;
  courseId?: string; // For course purchases
  items?: OrderItem[]; // For product purchases
  orderType?: 'COURSE' | 'CART';
  amount: number;
  currency: 'THB' | 'LAK';
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED';
  paymentMethod: string;
  paymentSlip?: string;
  createdAt: string;
  updatedAt?: string;
  shippingAddress?: string;
  trackingNumber?: string;
}

// Cart Types
export interface CartItem {
  id: string;
  userId: string;
  productId: string;
  quantity: number;
  createdAt: string;
}

// Settings Types
export interface Settings {
  id: string;
  key: string;
  value: string;
  description?: string;
  category?: string;
  updatedAt: string;
}

// Notification Types
export interface Notification {
  id: string;
  userId?: string; // If null, it's a global notification
  title: string;
  message: string;
  type: 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR';
  isRead: boolean;
  createdAt: string;
  updatedAt?: string;
}

// API Response Types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginationResponse<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// JWT Token Types
export interface JwtPayload {
  userId: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

// Form Types
export interface LoginForm {
  email: string;
  password: string;
}

export interface RegisterForm {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone?: string;
}

export interface CourseForm {
  title: string;
  description: string;
  price: number;
  category: string;
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  duration: number;
  thumbnail?: string;
}

export interface LessonForm {
  title: string;
  description?: string;
  videoUrl?: string;
  youtubeId?: string;
  videoType: 'youtube' | 'upload' | 'embed';
  content?: string;
  duration: number;
  order: number;
  isPreview: boolean;
}

// Admin Panel Types
export interface AdminStats {
  totalUsers: number;
  totalCourses: number;
  totalOrders: number;
  totalRevenue: number;
  recentOrders: Order[];
  popularCourses: Course[];
}

// Payment Types
export interface PaymentMethod {
  id: string;
  name: string;
  description: string;
  qrCodeImage?: string;
  bankAccount?: string;
  isActive: boolean;
}

export interface PaymentVerification {
  id: string;
  orderId: string;
  userId: string;
  userName: string;
  userEmail: string;
  courseTitle: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  paymentSlip?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  notes?: string;
}

// Search Types
export interface SearchFilters {
  category?: string;
  level?: string;
  priceMin?: number;
  priceMax?: number;
  sortBy?: 'price' | 'rating' | 'popularity' | 'newest';
  sortOrder?: 'asc' | 'desc';
}

export interface SearchResult<T> {
  items: T[];
  total: number;
  filters: SearchFilters;
}

// Component Props Types
export interface CourseCardProps {
  course: Course & {
    instructor: { name: string; avatar?: string };
    _count: { enrollments: number; reviews: number };
    averageRating?: number;
    isEnrolled?: boolean;
    progress?: number;
  };
  variant?: 'default' | 'compact' | 'featured';
}

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

// Error Types
export interface AppError extends Error {
  statusCode?: number;
  code?: string;
}

// Analytics Types
export interface AnalyticsData {
  totalUsers: number;
  activeUsers: number;
  totalCourses: number;
  totalRevenue: number;
  monthlyRevenue: Array<{ month: string; revenue: number }>;
  popularCourses: Array<{ id: string; title: string; enrollments: number }>;
  userGrowth: Array<{ date: string; users: number }>;
}

// Address Types
export interface Address {
  id: string;
  userId: string;
  name: string;
  phone: string;
  address: string;
  district: string;
  province: string;
  postalCode: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt?: string;
}

// Email Template Types
export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  body: string;
  type: 'WELCOME' | 'PASSWORD_RESET' | 'PAYMENT_CONFIRMATION' | 'COURSE_ENROLLMENT';
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

// File Upload Types
export interface UploadedFile {
  filename: string;
  originalName: string;
  mimetype: string;
  size: number;
  url: string;
  uploadedAt: string;
}

export interface UploadResponse {
  success: boolean;
  file?: UploadedFile;
  error?: string;
}
