'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ProtectedRoute from '@/components/ProtectedRoute';
import { 
  User, 
  Edit3, 
  BookOpen, 
  ShoppingBag, 
  MapPin, 
  Calendar,
  Clock,
  CheckCircle,
  Package,
  Settings,
  Phone,
  Mail,
  CreditCard,
  Award
} from 'lucide-react';

interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  createdAt: string;
}

interface EnrolledCourse {
  courseId: string;
  title: string;
  description: string;
  thumbnail: string;
  enrolledAt: string;
  instructor: {
    name: string;
  };
}

interface Order {
  id: string;
  orderNumber: string;
  total: number;
  status: string;
  createdAt: string;
  items: {
    courseId: string;
    title: string;
    price: number;
  }[];
}

const ProfilePage = () => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [enrolledCourses, setEnrolledCourses] = useState<EnrolledCourse[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('profile');
  const router = useRouter();

  const fetchUserProfile = async () => {
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
    } catch (error) {
      console.error('Error fetching user profile:', error);
    }
  };

  const fetchEnrolledCourses = async () => {
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
    } catch (error) {
      console.error('Error fetching enrolled courses:', error);
    }
  };

  const fetchOrders = async () => {
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
    } catch (error) {
      console.error('Error fetching orders:', error);
    }
  };

  useEffect(() => {
    fetchUserProfile();
    fetchEnrolledCourses();
    fetchOrders();
  }, [fetchUserProfile, fetchEnrolledCourses, fetchOrders]);
      
      const response = await fetch('/api/user/profile', {
        headers,
        credentials: 'include',
        cache: 'no-store'
      });
      
      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
      } else {
        console.error('Failed to fetch user profile');
        router.push('/login');
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
      router.push('/login');
    }
  };

  const fetchEnrolledCourses = async () => {
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      
      const response = await fetch('/api/user/courses', {
        headers,
        credentials: 'include',
        cache: 'no-store'
      });
      
      if (response.ok) {
        const data = await response.json();
        setEnrolledCourses(data.courses || []);
      } else {
        console.error('Failed to fetch enrolled courses');
        setEnrolledCourses([]);
      }
    } catch (error) {
      console.error('Error fetching enrolled courses:', error);
      setEnrolledCourses([]);
    }
  };

  const fetchOrders = async () => {
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      
      const response = await fetch('/api/user/orders', {
        headers,
        credentials: 'include',
        cache: 'no-store'
      });
      
      if (response.ok) {
        const data = await response.json();
        setOrders(data.orders || []);
      } else {
        console.error('Failed to fetch orders');
        setOrders([]);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('th-TH', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('th-TH', {
      style: 'currency',
      currency: 'THB'
    }).format(price);
  };

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed':
        return <Badge className="bg-green-100 text-green-800">ສຳເລັດແລ້ວ</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800">ລໍຖ້າ</Badge>;
      case 'cancelled':
        return <Badge className="bg-red-100 text-red-800">ຍົກເລີກ</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 pt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                  <User className="w-8 h-8 text-blue-600" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">{user?.name || 'ຜູ້ໃຊ້'}</h1>
                  <p className="text-gray-600">{user?.email}</p>
                </div>
              </div>
              <Button variant="outline" className="flex items-center space-x-2">
                <Edit3 className="w-4 h-4" />
                <span>ແກ້ໄຂໂປຣໄຟລ໌</span>
              </Button>
            </div>
          </div>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="profile" className="flex items-center space-x-2">
                <User className="w-4 h-4" />
                <span>ໂປຣໄຟລ໌</span>
              </TabsTrigger>
              <TabsTrigger value="courses" className="flex items-center space-x-2">
                <BookOpen className="w-4 h-4" />
                <span>ວິຊາທີ່ລົງທະບຽນ</span>
              </TabsTrigger>
              <TabsTrigger value="orders" className="flex items-center space-x-2">
                <ShoppingBag className="w-4 h-4" />
                <span>ປະຫວັດການສັ່ງຊື້</span>
              </TabsTrigger>
            </TabsList>

            {/* Profile Tab */}
            <TabsContent value="profile" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <User className="w-5 h-5" />
                      <span>ຂໍ້ມູນສ່ວນໂຕ</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center space-x-3">
                      <Mail className="w-4 h-4 text-gray-500" />
                      <div>
                        <p className="text-sm text-gray-500">ອີເມລ</p>
                        <p className="font-medium">{user?.email || 'ບໍ່ມີຂໍ້ມູນ'}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <Phone className="w-4 h-4 text-gray-500" />
                      <div>
                        <p className="text-sm text-gray-500">ເບີໂທລະສັບ</p>
                        <p className="font-medium">{user?.phone || 'ບໍ່ມີຂໍ້ມູນ'}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <MapPin className="w-4 h-4 text-gray-500" />
                      <div>
                        <p className="text-sm text-gray-500">ທີ່ຢູ່</p>
                        <p className="font-medium">{user?.address || 'ບໍ່ມີຂໍ້ມູນ'}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <Calendar className="w-4 h-4 text-gray-500" />
                      <div>
                        <p className="text-sm text-gray-500">ວັນທີ່ສະໝັກສະມາຊິກ</p>
                        <p className="font-medium">{user?.createdAt ? formatDate(user.createdAt) : 'ບໍ່ມີຂໍ້ມູນ'}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Award className="w-5 h-5" />
                      <span>ສະຖິຕິ</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center p-4 bg-blue-50 rounded-lg">
                        <div className="text-2xl font-bold text-blue-600">{enrolledCourses.length}</div>
                        <div className="text-sm text-gray-600">ວິຊາທີ່ລົງທະບຽນ</div>
                      </div>
                      <div className="text-center p-4 bg-green-50 rounded-lg">
                        <div className="text-2xl font-bold text-green-600">{orders.length}</div>
                        <div className="text-sm text-gray-600">ການສັ່ງຊື້ທັງໝົດ</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Courses Tab */}
            <TabsContent value="courses" className="space-y-6">
              {enrolledCourses.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-12">
                    <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">ບໍ່ມີວິຊາທີ່ລົງທະບຽນ</h3>
                    <p className="text-gray-600 mb-4">ເລີ່ມຕົ້ນການຮຽນຮູ້ດ້ວຍການເລືອກວິຊາທີ່ຄ່ອນ</p>
                    <Link href="/courses">
                      <Button>ເບິ່ງວິຊາທັງໝົດ</Button>
                    </Link>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {enrolledCourses.map((course) => (
                    <Card key={course.courseId} className="hover:shadow-lg transition-shadow">
                      <div className="relative h-48">
                        <Image
                          src={course.thumbnail}
                          alt={course.title}
                          fill
                          className="object-cover rounded-t-lg"
                        />
                      </div>
                      <CardContent className="p-4">
                        <h3 className="font-semibold text-lg mb-2 line-clamp-2">{course.title}</h3>
                        <p className="text-gray-600 text-sm mb-3 line-clamp-2">{course.description}</p>
                        <div className="flex items-center justify-between text-sm text-gray-500 mb-3">
                          <span>{course.instructor.name}</span>
                          <span>{formatDate(course.enrolledAt)}</span>
                        </div>
                        <Link href={`/courses/${course.courseId}`}>
                          <Button className="w-full">
                            ສືບຕໍ່ຮຽນ
                          </Button>
                        </Link>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Orders Tab */}
            <TabsContent value="orders" className="space-y-6">
              {orders.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-12">
                    <ShoppingBag className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">ບໍ່ມີປະຫວັດການສັ່ງຊື້</h3>
                    <p className="text-gray-600 mb-4">ເລີ່ມຕົ້ນການຊື້ວິຊາຮຽນ</p>
                    <Link href="/courses">
                      <Button>ເບິ່ງວິຊາທັງໝົດ</Button>
                    </Link>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => (
                    <Card key={order.id}>
                      <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                          <CardTitle className="text-lg">ໃບສັ່ງ #{order.orderNumber}</CardTitle>
                          <p className="text-sm text-gray-600">{formatDate(order.createdAt)}</p>
                        </div>
                        <div className="text-right">
                          {getStatusBadge(order.status)}
                          <p className="text-lg font-bold mt-1">{formatPrice(order.total)}</p>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          {order.items.map((item, index) => (
                            <div key={index} className="flex justify-between items-center py-2 border-b last:border-b-0">
                              <div>
                                <p className="font-medium">{item.title}</p>
                              </div>
                              <p className="font-medium">{formatPrice(item.price)}</p>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </ProtectedRoute>
  );
};

export default ProfilePage;
