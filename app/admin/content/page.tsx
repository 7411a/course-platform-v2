'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { 
  Upload, 
  Save, 
  Image as ImageIcon, 
  Globe, 
  BarChart3, 
  BookOpen,
  Settings,
  Plus,
  Trash2,
  Edit,
  Eye,
  RefreshCw,
  FileText,
  Link as LinkIcon
} from "lucide-react";
import Image from "next/image";
import ProtectedRoute from '@/components/ProtectedRoute';

interface SiteSettings {
  siteName: string;
  siteDescription: string;
  logoUrl: string;
  favicon: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  socialMedia: {
    facebook: string;
    instagram: string;
    youtube: string;
    tiktok: string;
  };
}

interface FooterContent {
  companyInfo: {
    description: string;
    address: string;
    phone: string;
    email: string;
  };
  quickLinks: Array<{
    id: string;
    title: string;
    url: string;
    isActive: boolean;
  }>;
  socialLinks: Array<{
    id: string;
    platform: string;
    url: string;
    isActive: boolean;
  }>;
  copyright: string;
}

interface RecommendedCourse {
  id: string;
  courseId: string;
  title: string;
  description: string;
  thumbnail: string;
  price: number;
  isActive: boolean;
  order: number;
}

interface SiteStats {
  studentsCount: number;
  coursesCount: number;
  instructorsCount: number;
  satisfactionRate: number;
  completionRate: number;
  enrollmentGrowth: number;
  isVisible: boolean;
}

export default function ContentManagementPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingFavicon, setUploadingFavicon] = useState(false);
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  // State for different content types
  const [siteSettings, setSiteSettings] = useState<SiteSettings>({
    siteName: '',
    siteDescription: '',
    logoUrl: '',
    favicon: '',
    contactEmail: '',
    contactPhone: '',
    address: '',
    socialMedia: {
      facebook: '',
      instagram: '',
      youtube: '',
      tiktok: ''
    }
  });

  const [footerContent, setFooterContent] = useState<FooterContent>({
    companyInfo: {
      description: '',
      address: '',
      phone: '',
      email: ''
    },
    quickLinks: [],
    socialLinks: [],
    copyright: ''
  });

  const [recommendedCourses, setRecommendedCourses] = useState<RecommendedCourse[]>([]);
  const [availableCourses, setAvailableCourses] = useState<any[]>([]);
  const [siteStats, setSiteStats] = useState<SiteStats>({
    studentsCount: 0,
    coursesCount: 0,
    instructorsCount: 0,
    satisfactionRate: 0,
    completionRate: 0,
    enrollmentGrowth: 0,
    isVisible: true
  });

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  // Load content data
  useEffect(() => {
    const loadContent = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('token');
        const headers = {
          'Authorization': `Bearer ${token}`
        };
        
        // Load all content data in parallel
        const [settingsRes, footerRes, coursesRes, statsRes, availableCoursesRes] = await Promise.all([
          fetch('/api/admin/settings', { headers }), // เปลี่ยนจาก content/settings เป็น admin/settings
          fetch('/api/admin/content/footer', { headers }),
          fetch('/api/admin/content/recommended-courses', { headers }),
          fetch('/api/admin/content/stats', { headers }),
          fetch('/api/admin/courses', { headers })
        ]);

        if (settingsRes.ok) {
          const settingsResponse = await settingsRes.json();
          const settingsData = settingsResponse.settings || settingsResponse;
          // แปลงข้อมูลจาก API format เป็น component format
          setSiteSettings({
            siteName: settingsData.siteName || '',
            siteDescription: settingsData.siteDescription || '',
            logoUrl: settingsData.logoUrl || '',
            favicon: settingsData.favicon || '',
            contactEmail: settingsData.contactEmail || '',
            contactPhone: settingsData.contactPhone || '',
            address: settingsData.address || '',
            socialMedia: settingsData.socialMedia || 
              { facebook: '', instagram: '', youtube: '', tiktok: '' }
          });
        }

        if (footerRes.ok) {
          const footerData = await footerRes.json();
          if (footerData.success) {
            setFooterContent(footerData.content);
          }
        }

        if (coursesRes.ok) {
          const coursesData = await coursesRes.json();
          if (coursesData.success) {
            setRecommendedCourses(coursesData.courses);
          }
        }

        if (statsRes.ok) {
          const statsData = await statsRes.json();
          if (statsData.success) {
            setSiteStats(statsData.stats);
          }
        }

        if (availableCoursesRes.ok) {
          const availableData = await availableCoursesRes.json();
          if (availableData.success) {
            setAvailableCourses(availableData.courses);
          }
        }

      } catch (error) {
        console.error('Error loading content:', error);
        showNotification('ເກີດຂໍ້ຜິດພາດໃນການໂຫຼດຂໍ້ມູນ', 'error');
      } finally {
        setLoading(false);
      }
    };

    loadContent();
  }, []);

  // Save functions for each content type
  const saveSiteSettings = async () => {
    try {
      setSaving(true);
      const token = localStorage.getItem('token');
      
      // Format data for MySQL settings
      const settingsData = {
        siteName: siteSettings.siteName,
        siteDescription: siteSettings.siteDescription,
        logoImage: siteSettings.logoUrl,
        faviconImage: siteSettings.favicon,
        contactEmail: siteSettings.contactEmail,
        phone: siteSettings.contactPhone,
        address: siteSettings.address,
        // Social media can be stored as JSON string
        socialMediaLinks: JSON.stringify(siteSettings.socialMedia)
      };
      
      const response = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(settingsData)
      });

      const responseData = await response.json();
      
      if (responseData.success) {
        showNotification('ບັນທຶກການຕັ້ງຄ່າສຳເລັດ');
        
        // Trigger settings change event for Header component
        if (typeof window !== 'undefined') {
          const event = new CustomEvent('settingsChange');
          window.dispatchEvent(event);
        }
      } else {
        throw new Error(responseData.error);
      }
    } catch (error) {
      showNotification('ເກີດຂໍ້ຜິດພາດໃນການບັນທຶກ', 'error');
    } finally {
      setSaving(false);
    }
  };

  const saveFooterContent = async () => {
    try {
      setSaving(true);
      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/content/footer', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(footerContent)
      });

      const data = await response.json();
      if (data.success) {
        showNotification('ບັນທຶກຂໍ້ມູນ Footer ສຳເລັດ');
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      showNotification('ເກີດຂໍ້ຜິດພາດໃນການບັນທຶກ', 'error');
    } finally {
      setSaving(false);
    }
  };

  const saveRecommendedCourses = async () => {
    try {
      setSaving(true);
      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/content/recommended-courses', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ courses: recommendedCourses })
      });

      const data = await response.json();
      if (data.success) {
        showNotification('ບັນທຶກຄອສແນະນຳສຳເລັດ');
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      showNotification('ເກີດຂໍ້ຜິດພາດໃນການບັນທຶກ', 'error');
    } finally {
      setSaving(false);
    }
  };

  const saveSiteStats = async () => {
    try {
      setSaving(true);
      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/content/stats', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ stats: siteStats })
      });

      const data = await response.json();
      if (data.success) {
        showNotification('ບັນທຶກສະຖິຕິສຳເລັດ');
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      showNotification('ເກີດຂໍ້ຜິດພາດໃນການບັນທຶກ', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Helper functions
  const addQuickLink = () => {
    const newLink = {
      id: Date.now().toString(),
      title: '',
      url: '',
      isActive: true
    };
    setFooterContent(prev => ({
      ...prev,
      quickLinks: [...prev.quickLinks, newLink]
    }));
  };

  const removeQuickLink = (id: string) => {
    setFooterContent(prev => ({
      ...prev,
      quickLinks: prev.quickLinks.filter(link => link.id !== id)
    }));
  };

  const addSocialLink = () => {
    const newLink = {
      id: Date.now().toString(),
      platform: '',
      url: '',
      isActive: true
    };
    setFooterContent(prev => ({
      ...prev,
      socialLinks: [...prev.socialLinks, newLink]
    }));
  };

  const removeSocialLink = (id: string) => {
    setFooterContent(prev => ({
      ...prev,
      socialLinks: prev.socialLinks.filter(link => link.id !== id)
    }));
  };

  const addRecommendedCourse = (courseId: string) => {
    const course = availableCourses.find(c => c.id === courseId);
    if (!course) return;

    const newRecommended: RecommendedCourse = {
      id: Date.now().toString(),
      courseId: course.id,
      title: course.title,
      description: course.description,
      thumbnail: course.thumbnail || '',
      price: course.price || 0,
      isActive: true,
      order: recommendedCourses.length + 1
    };

    setRecommendedCourses(prev => [...prev, newRecommended]);
  };

  const removeRecommendedCourse = (id: string) => {
    setRecommendedCourses(prev => prev.filter(course => course.id !== id));
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">ຈັດການເນື້ອຫາ</h1>
          <p className="text-gray-600 mt-2">ຈັດການໂລໂກ້, Footer, ຄອສແນະນຳ ແລະ ສະຖິຕິ</p>
        </div>
      </div>

      {/* Notification */}
      {notification && (
        <div className={`mb-6 p-4 rounded-lg ${
          notification.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
        }`}>
          {notification.message}
        </div>
      )}

      <Tabs defaultValue="site-settings" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="site-settings" className="flex items-center gap-2">
            <Settings className="w-4 h-4" />
            ການຕັ້ງຄ່າ & ໂລໂກ້
          </TabsTrigger>
          <TabsTrigger value="footer" className="flex items-center gap-2">
            <Globe className="w-4 h-4" />
            Footer
          </TabsTrigger>
          <TabsTrigger value="recommended-courses" className="flex items-center gap-2">
            <BookOpen className="w-4 h-4" />
            ຄອສແນະນຳ
          </TabsTrigger>
          <TabsTrigger value="statistics" className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4" />
            ສະຖິຕິ
          </TabsTrigger>
        </TabsList>

        {/* Site Settings & Logo Tab */}
        <TabsContent value="site-settings">
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ImageIcon className="w-5 h-5" />
                  ໂລໂກ້ ແລະ ຮູບພາບ
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Logo Upload */}
                <div className="space-y-4">
                  <Label>ໂລໂກ້ເວັບໄຊທ໌</Label>
                  <div className="flex items-center gap-4">
                    {siteSettings.logoUrl && (
                      <div className="relative w-32 h-32 border rounded-lg overflow-hidden bg-gray-50">
                        <Image
                          src={siteSettings.logoUrl.startsWith('/uploads/') ? `/api${siteSettings.logoUrl}` : siteSettings.logoUrl}
                          alt="Site Logo"
                          fill
                          className="object-contain"
                          unoptimized={siteSettings.logoUrl.startsWith('/uploads/')}
                          onError={(e) => {
                            console.error('Logo image failed to load:', siteSettings.logoUrl);
                            // Clear the logoUrl on error to prevent infinite loading
                            setSiteSettings(prev => ({ ...prev, logoUrl: '' }));
                          }}
                        />
                      </div>
                    )}
                    <div className="space-y-2">
                      <Input
                        type="file"
                        accept="image/*"
                        disabled={uploadingLogo}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            try {
                              setUploadingLogo(true);
                              const formData = new FormData();
                              formData.append('file', file);
                              
                              const response = await fetch('/api/upload', {
                                method: 'POST',
                                body: formData
                              });
                              
                              if (response.ok) {
                                const data = await response.json();
                                setSiteSettings(prev => ({
                                  ...prev,
                                  logoUrl: data.url
                                }));
                                showNotification('ອັບໂຫລດໂລໂກ້ສຳເລັດ');
                              } else {
                                const errorData = await response.json();
                                throw new Error(errorData.error || 'ການອັບໂຫລດລົ້ມເຫລວ');
                              }
                            } catch (error) {
                              console.error('Logo upload error:', error);
                              showNotification(`ເກີດຂໍ້ຜິດພາດໃນການອັບໂຫລດ: ${error.message}`, 'error');
                            } finally {
                              setUploadingLogo(false);
                            }
                          }
                        }}
                      />
                      {uploadingLogo && <p className="text-sm text-blue-600">ກຳລັງອັບໂຫລດ...</p>}
                      <p className="text-sm text-gray-500">PNG, JPG ຫຼື SVG (ແນະນຳ: 200x80px)</p>
                    </div>
                  </div>
                </div>

                {/* Favicon Upload */}
                <div className="space-y-4">
                  <Label>Favicon</Label>
                  <div className="flex items-center gap-4">
                    {siteSettings.favicon && (
                      <div className="relative w-8 h-8 border rounded overflow-hidden bg-gray-50">
                        <Image
                          src={siteSettings.favicon.startsWith('/uploads/') ? `/api${siteSettings.favicon}` : siteSettings.favicon}
                          alt="Favicon"
                          fill
                          className="object-contain"
                          unoptimized={siteSettings.favicon.startsWith('/uploads/')}
                          onError={(e) => {
                            console.error('Favicon image failed to load:', siteSettings.favicon);
                          }}
                        />
                      </div>
                    )}
                    <div className="space-y-2">
                      <Input
                        type="file"
                        accept="image/*"
                        disabled={uploadingFavicon}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            try {
                              setUploadingFavicon(true);
                              const formData = new FormData();
                              formData.append('file', file);
                              
                              const response = await fetch('/api/upload', {
                                method: 'POST',
                                body: formData
                              });
                              
                              if (response.ok) {
                                const data = await response.json();
                                setSiteSettings(prev => ({
                                  ...prev,
                                  favicon: data.url
                                }));
                                showNotification('ອັບໂຫລດ Favicon ສຳເລັດ');
                              } else {
                                const errorData = await response.json();
                                throw new Error(errorData.error || 'ການອັບໂຫລດລົ້ມເຫລວ');
                              }
                            } catch (error) {
                              console.error('Favicon upload error:', error);
                              showNotification(`ເກີດຂໍ້ຜິດພາດໃນການອັບໂຫລດ: ${error.message}`, 'error');
                            } finally {
                              setUploadingFavicon(false);
                            }
                          }
                        }}
                      />
                      {uploadingFavicon && <p className="text-sm text-blue-600">ກຳລັງອັບໂຫລດ...</p>}
                      <p className="text-sm text-gray-500">ICO ຫຼື PNG (ແນະນຳ: 32x32px)</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>ຂໍ້ມູນເວັບໄຊທ໌</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>ຊື່ເວັບໄຊທ໌</Label>
                  <Input
                    value={siteSettings.siteName}
                    onChange={(e) => setSiteSettings(prev => ({
                      ...prev,
                      siteName: e.target.value
                    }))}
                    placeholder="ຊື່ເວັບໄຊທ໌"
                  />
                </div>

                <div className="space-y-2">
                  <Label>ຄຳອະທິບາຍເວັບໄຊທ໌</Label>
                  <Textarea
                    value={siteSettings.siteDescription}
                    onChange={(e) => setSiteSettings(prev => ({
                      ...prev,
                      siteDescription: e.target.value
                    }))}
                    placeholder="ຄຳອະທິບາຍເວັບໄຊທ໌"
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>ອີເມລຕິດຕໍ່</Label>
                    <Input
                      type="email"
                      value={siteSettings.contactEmail}
                      onChange={(e) => setSiteSettings(prev => ({
                        ...prev,
                        contactEmail: e.target.value
                      }))}
                      placeholder="contact@example.com"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>ເບີໂທຕິດຕໍ່</Label>
                    <Input
                      value={siteSettings.contactPhone}
                      onChange={(e) => setSiteSettings(prev => ({
                        ...prev,
                        contactPhone: e.target.value
                      }))}
                      placeholder="+856 20 1234 5678"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>ທີ່ຢູ່</Label>
                  <Textarea
                    value={siteSettings.address}
                    onChange={(e) => setSiteSettings(prev => ({
                      ...prev,
                      address: e.target.value
                    }))}
                    placeholder="ທີ່ຢູ່ບໍລິສັດ"
                    rows={2}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Social Media</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Facebook</Label>
                    <Input
                      value={siteSettings.socialMedia.facebook}
                      onChange={(e) => setSiteSettings(prev => ({
                        ...prev,
                        socialMedia: {
                          ...prev.socialMedia,
                          facebook: e.target.value
                        }
                      }))}
                      placeholder="https://facebook.com/yourpage"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Instagram</Label>
                    <Input
                      value={siteSettings.socialMedia.instagram}
                      onChange={(e) => setSiteSettings(prev => ({
                        ...prev,
                        socialMedia: {
                          ...prev.socialMedia,
                          instagram: e.target.value
                        }
                      }))}
                      placeholder="https://instagram.com/yourpage"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>YouTube</Label>
                    <Input
                      value={siteSettings.socialMedia.youtube}
                      onChange={(e) => setSiteSettings(prev => ({
                        ...prev,
                        socialMedia: {
                          ...prev.socialMedia,
                          youtube: e.target.value
                        }
                      }))}
                      placeholder="https://youtube.com/yourchannel"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>TikTok</Label>
                    <Input
                      value={siteSettings.socialMedia.tiktok}
                      onChange={(e) => setSiteSettings(prev => ({
                        ...prev,
                        socialMedia: {
                          ...prev.socialMedia,
                          tiktok: e.target.value
                        }
                      }))}
                      placeholder="https://tiktok.com/@yourpage"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button
                onClick={saveSiteSettings}
                disabled={saving}
                className="flex items-center gap-2"
              >
                {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                ບັນທຶກການຕັ້ງຄ່າ
              </Button>
            </div>
          </div>
        </TabsContent>

        {/* Footer Tab */}
        <TabsContent value="footer">
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle>ຂໍ້ມູນບໍລິສັດ</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>ຄຳອະທິບາຍບໍລິສັດ</Label>
                  <Textarea
                    value={footerContent.companyInfo.description}
                    onChange={(e) => setFooterContent(prev => ({
                      ...prev,
                      companyInfo: {
                        ...prev.companyInfo,
                        description: e.target.value
                      }
                    }))}
                    placeholder="ຄຳອະທິບາຍບໍລິສັດທີ່ຈະສະແດງໃນ Footer"
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>ອີເມລ</Label>
                    <Input
                      type="email"
                      value={footerContent.companyInfo.email}
                      onChange={(e) => setFooterContent(prev => ({
                        ...prev,
                        companyInfo: {
                          ...prev.companyInfo,
                          email: e.target.value
                        }
                      }))}
                      placeholder="contact@company.com"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>ເບີໂທ</Label>
                    <Input
                      value={footerContent.companyInfo.phone}
                      onChange={(e) => setFooterContent(prev => ({
                        ...prev,
                        companyInfo: {
                          ...prev.companyInfo,
                          phone: e.target.value
                        }
                      }))}
                      placeholder="+856 20 1234 5678"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>ທີ່ຢູ່</Label>
                  <Textarea
                    value={footerContent.companyInfo.address}
                    onChange={(e) => setFooterContent(prev => ({
                      ...prev,
                      companyInfo: {
                        ...prev.companyInfo,
                        address: e.target.value
                      }
                    }))}
                    placeholder="ທີ່ຢູ່ບໍລິສັດ"
                    rows={2}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Copyright</Label>
                  <Input
                    value={footerContent.copyright}
                    onChange={(e) => setFooterContent(prev => ({
                      ...prev,
                      copyright: e.target.value
                    }))}
                    placeholder="© 2024 Company Name. All rights reserved."
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Quick Links
                  <Button onClick={addQuickLink} size="sm" variant="outline">
                    <Plus className="w-4 h-4 mr-2" />
                    ເພີ່ມລິ້ງ
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {footerContent.quickLinks.map((link, index) => (
                    <div key={link.id} className="flex items-center gap-4 p-4 border rounded-lg">
                      <div className="flex-1 grid grid-cols-2 gap-4">
                        <Input
                          value={link.title}
                          onChange={(e) => {
                            const updated = footerContent.quickLinks.map(l =>
                              l.id === link.id ? { ...l, title: e.target.value } : l
                            );
                            setFooterContent(prev => ({ ...prev, quickLinks: updated }));
                          }}
                          placeholder="ຊື່ລິ້ງ"
                        />
                        <Input
                          value={link.url}
                          onChange={(e) => {
                            const updated = footerContent.quickLinks.map(l =>
                              l.id === link.id ? { ...l, url: e.target.value } : l
                            );
                            setFooterContent(prev => ({ ...prev, quickLinks: updated }));
                          }}
                          placeholder="/about หรือ https://example.com"
                        />
                      </div>
                      <Switch
                        checked={link.isActive}
                        onCheckedChange={(checked) => {
                          const updated = footerContent.quickLinks.map(l =>
                            l.id === link.id ? { ...l, isActive: checked } : l
                          );
                          setFooterContent(prev => ({ ...prev, quickLinks: updated }));
                        }}
                      />
                      <Button
                        onClick={() => removeQuickLink(link.id)}
                        size="sm"
                        variant="destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button
                onClick={saveFooterContent}
                disabled={saving}
                className="flex items-center gap-2"
              >
                {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                ບັນທຶກ Footer
              </Button>
            </div>
          </div>
        </TabsContent>

        {/* Recommended Courses Tab */}
        <TabsContent value="recommended-courses">
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  ຄອສແນະນຳ
                  <div className="flex items-center gap-2">
                    <select
                      className="px-3 py-2 border rounded-md"
                      onChange={(e) => {
                        if (e.target.value) {
                          addRecommendedCourse(e.target.value);
                          e.target.value = '';
                        }
                      }}
                    >
                      <option value="">ເລືອກຄອສເພື່ອເພີ່ມ</option>
                      {availableCourses
                        .filter(course => !recommendedCourses.some(rec => rec.courseId === course.id))
                        .map(course => (
                          <option key={course.id} value={course.id}>
                            {course.title}
                          </option>
                        ))
                      }
                    </select>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recommendedCourses.map((course, index) => (
                    <div key={course.id} className="flex items-center gap-4 p-4 border rounded-lg">
                      {course.thumbnail && (
                        <div className="relative w-20 h-20 rounded overflow-hidden flex-shrink-0">
                          <Image
                            src={course.thumbnail}
                            alt={course.title}
                            fill
                            className="object-cover"
                          />
                        </div>
                      )}
                      <div className="flex-1">
                        <h3 className="font-medium">{course.title}</h3>
                        <p className="text-sm text-gray-600 mt-1">{course.description}</p>
                        <p className="text-sm font-medium text-green-600 mt-2">
                          {course.price.toLocaleString()} ₭
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={course.isActive ? "default" : "secondary"}>
                          {course.isActive ? "ເປີດໃຊ້" : "ປິດໃຊ້"}
                        </Badge>
                        <Switch
                          checked={course.isActive}
                          onCheckedChange={(checked) => {
                            const updated = recommendedCourses.map(c =>
                              c.id === course.id ? { ...c, isActive: checked } : c
                            );
                            setRecommendedCourses(updated);
                          }}
                        />
                        <Button
                          onClick={() => removeRecommendedCourse(course.id)}
                          size="sm"
                          variant="destructive"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}

                  {recommendedCourses.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      ຍັງບໍ່ມີຄອສແນະນຳ ກະລຸນາເລືອກຄອສຈາກລາຍການດ້ານເທິງ
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button
                onClick={saveRecommendedCourses}
                disabled={saving}
                className="flex items-center gap-2"
              >
                {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                ບັນທຶກຄອສແນະນຳ
              </Button>
            </div>
          </div>
        </TabsContent>

        {/* Statistics Tab */}
        <TabsContent value="statistics">
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  ສະຖິຕິເວັບໄຊທ໌
                  <Switch
                    checked={siteStats.isVisible}
                    onCheckedChange={(checked) => setSiteStats(prev => ({
                      ...prev,
                      isVisible: checked
                    }))}
                  />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>ຈຳນວນຄອສທັງໝົດ</Label>
                    <Input
                      type="number"
                      value={siteStats.coursesCount}
                      onChange={(e) => setSiteStats(prev => ({
                        ...prev,
                        coursesCount: parseInt(e.target.value) || 0
                      }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>ຈຳນວນນັກຮຽນທັງໝົດ</Label>
                    <Input
                      type="number"
                      value={siteStats.studentsCount}
                      onChange={(e) => setSiteStats(prev => ({
                        ...prev,
                        studentsCount: parseInt(e.target.value) || 0
                      }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>ຈຳນວນຄູຝຶກທັງໝົດ</Label>
                    <Input
                      type="number"
                      value={siteStats.instructorsCount}
                      onChange={(e) => setSiteStats(prev => ({
                        ...prev,
                        instructorsCount: parseInt(e.target.value) || 0
                      }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>ອັດຕາຄວາມພໍໃຈ (%)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={siteStats.satisfactionRate}
                      onChange={(e) => setSiteStats(prev => ({
                        ...prev,
                        satisfactionRate: parseFloat(e.target.value) || 0
                      }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>ອັດຕາການສຳເລັດ (%)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={siteStats.completionRate}
                      onChange={(e) => setSiteStats(prev => ({
                        ...prev,
                        completionRate: parseFloat(e.target.value) || 0
                      }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>ການເຕີບໂຕ (%)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={siteStats.enrollmentGrowth}
                      onChange={(e) => setSiteStats(prev => ({
                        ...prev,
                        enrollmentGrowth: parseFloat(e.target.value) || 0
                      }))}
                    />
                  </div>
                </div>

                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium mb-2">ຕົວຢ່າງການສະແດງຜົນ:</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                    <div className="bg-white p-4 rounded">
                      <div className="text-2xl font-bold text-blue-600">{(siteStats.coursesCount || 0).toLocaleString()}</div>
                      <div className="text-sm text-gray-600">ຄອສຮຽນ</div>
                    </div>
                    <div className="bg-white p-4 rounded">
                      <div className="text-2xl font-bold text-green-600">{(siteStats.studentsCount || 0).toLocaleString()}</div>
                      <div className="text-sm text-gray-600">ນັກຮຽນ</div>
                    </div>
                    <div className="bg-white p-4 rounded">
                      <div className="text-2xl font-bold text-purple-600">{(siteStats.instructorsCount || 0).toLocaleString()}</div>
                      <div className="text-sm text-gray-600">ຄູຝຶກ</div>
                    </div>
                    <div className="bg-white p-4 rounded">
                      <div className="text-2xl font-bold text-orange-600">{(siteStats.enrollmentGrowth || 0).toLocaleString()}%</div>
                      <div className="text-sm text-gray-600">ການເຕີບໂຕ</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button
                onClick={saveSiteStats}
                disabled={saving}
                className="flex items-center gap-2"
              >
                {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                ບັນທຶກສະຖິຕິ
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
