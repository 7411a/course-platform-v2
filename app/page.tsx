'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BookOpen, Play, ShoppingCart, Wrench, Monitor, Facebook, Instagram, Youtube, Phone, Mail, MapPin, Video, MessageCircle, Sparkles, Users, Award, TrendingUp, ArrowRight, Star } from "lucide-react";

interface HomepageData {
  hero: {
    title: string;
    titleHighlights: {
      highlight1: string;
      highlight1Color: string;
      highlight2: string;
      highlight2Color: string;
    };
    subtitle: string;
    buttons: {
      primary: { text: string; link: string; color: string };
      secondary: { text: string; link: string };
    };
  };
  featuredSection: {
    title: string;
    items: Array<{
      id: number;
      type: string;
      title: string;
      description: string;
      price: string;
      icon: string;
      color: string;
      link: string;
    }>;
  };
  stats: {
    title: string;
    backgroundColor: string;
    items: Array<{
      value: string;
      label: string;
    }>;
  };
  cta: {
    title: string;
    subtitle: string;
    buttons: {
      primary: { text: string; link: string };
      secondary: { text: string; link: string };
    };
  };
  footer?: {
    companyName: string;
    copyright: string;
    description: string;
    contact: {
      phone: string;
      email: string;
      address: string;
    };
    socialLinks: Array<{
      platform: string;
      url: string;
      label: string;
      active: boolean;
    }>;
    quickLinks: Array<{
      title: string;
      url: string;
      active: boolean;
    }>;
  };
}

const iconMap: Record<string, any> = {
  ShoppingCart,
  Play,
  Wrench,
  Monitor,
  BookOpen,
  Sparkles,
  Users,
  Award,
  TrendingUp
};

const socialIconMap: Record<string, any> = {
  facebook: Facebook,
  instagram: Instagram,
  youtube: Youtube,
  tiktok: Video,
  whatsapp: MessageCircle,
  line: Phone,
  twitter: Play,
  linkedin: Play
};

export default function HomePage() {
  const [data, setData] = useState<HomepageData | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch('/api/homepage');
        const jsonData = await response.json();
        setData(jsonData);
      } catch (error) {
        console.error('Error loading homepage data:', error);
      } finally {
        setLoading(false);
      }
    };

    const checkAuthAndRedirect = () => {
      const token = localStorage.getItem('token');
      const userRole = localStorage.getItem('userRole');
      
      if (token && userRole) {
        // User is logged in, redirect based on role
        if (userRole === 'ADMIN') {
          router.push('/admin');
          return;
        } else {
          router.push('/dashboard');
          return;
        }
      }
    };

    // Check auth status immediately
    checkAuthAndRedirect();

    // Fetch homepage data
    fetchData();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-indigo-50">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full mb-4 mx-auto"></div>
          <p className="text-gray-600 font-medium">ກຳລັງໂຫຼດ...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-indigo-50">
        <div className="text-center">
          <div className="text-red-500 text-lg font-medium mb-4">ເກີດຂໍ້ຜິດພາດໃນການໂຫຼດຂໍ້ມູນ</div>
          <Button onClick={() => window.location.reload()} variant="outline">
            ລອງໃໝ່
          </Button>
        </div>
      </div>
    );
  }

  const getHighlightedTitle = () => {
    if (!data?.hero?.title || !data?.hero?.titleHighlights) {
      return data?.hero?.title || 'Loading...';
    }
    
    const title = data.hero.title;
    const titleHighlights = data.hero.titleHighlights;
    const parts = title.split(new RegExp(`(${titleHighlights.highlight1}|${titleHighlights.highlight2})`, 'gi'));
    
    return parts.map((part, index) => {
      if (part.toLowerCase() === titleHighlights.highlight1.toLowerCase()) {
        return <span key={index} className={`text-${titleHighlights.highlight1Color}-600`}>{part}</span>;
      } else if (part.toLowerCase() === titleHighlights.highlight2.toLowerCase()) {
        return <span key={index} className={`text-${titleHighlights.highlight2Color}-600`}>{part}</span>;
      }
      return part;
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50">
      {/* Hero Section */}
      <section className="pt-20 pb-32 px-4 text-center">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-5xl md:text-7xl font-bold text-gray-900 mb-6 leading-tight">
            {getHighlightedTitle()}
          </h1>
          <p className="text-xl md:text-2xl text-gray-600 mb-12 max-w-3xl mx-auto leading-relaxed">
            {data.hero?.subtitle}
          </p>
          <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
            <Link href={data.hero?.buttons?.primary?.link || '#'}>
              <Button size="lg" className={`bg-${data.hero?.buttons?.primary?.color || 'blue'}-600 hover:bg-${data.hero?.buttons?.primary?.color || 'blue'}-700 text-white px-8 py-4 text-lg font-semibold rounded-full shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105`}>
                {data.hero?.buttons?.primary?.text || 'ເລີ່ມຕົ້ນ'}
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link href={data.hero?.buttons?.secondary?.link || '#'}>
              <Button variant="outline" size="lg" className="px-8 py-4 text-lg font-semibold rounded-full border-2 hover:bg-gray-50 transition-all duration-200">
                {data.hero?.buttons?.secondary?.text || 'ຮຽນຮູ້ເພີ່ມເຕີມ'}
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Section */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
              {data.featuredSection?.title}
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {data.featuredSection?.items?.map((item) => {
              const IconComponent = iconMap[item.icon];
              
              return (
                <Card key={item.id} className="group hover:shadow-2xl transition-all duration-300 transform hover:scale-105 border-0 shadow-lg">
                  <CardHeader className="text-center pb-4">
                    <div className={`w-16 h-16 bg-gradient-to-br ${item.color} rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300`}>
                      {IconComponent && <IconComponent className="h-8 w-8 text-white" />}
                    </div>
                    <CardTitle className="text-xl font-bold text-gray-900">{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-center">
                    <CardDescription className="text-gray-600 mb-4 leading-relaxed">
                      {item.description}
                    </CardDescription>
                    <div className="text-2xl font-bold text-indigo-600 mb-6">
                      {item.price}
                    </div>
                    <Link href={item.link}>
                      <Button className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold py-3 rounded-full transition-all duration-200 transform hover:scale-105">
                        ເລີ່ມຕົ້ນ
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className={`py-20 px-4 ${data.stats?.backgroundColor || 'bg-blue-600'}`}>
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">
              {data.stats?.title || 'ສະຖິຕິຂອງພວກເຮົາ'}
            </h2>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {data.stats?.items?.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-4xl md:text-5xl font-bold text-white mb-2">
                  {stat.value}
                </div>
                <div className="text-xl text-blue-100 font-medium">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            {data.cta?.title || 'ພ້ອມທີ່ຈະເລີ່ມຕົ້ນແລ້ວຫຼືຍັງ?'}
          </h2>
          <p className="text-xl text-gray-600 mb-12 leading-relaxed">
            {data.cta?.subtitle || 'ເຂົ້າຮ່ວມກັບພວກເຮົາມື້ນີ້ແລະເລີ່ມຕົ້ນການຮຽນຮູ້ທີ່ຈະປ່ຽນແປງຊີວິດຂອງທ່ານ'}
          </p>
          <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
            <Link href={data.cta?.buttons?.primary?.link || '#'}>
              <Button size="lg" className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white px-8 py-4 text-lg font-semibold rounded-full shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105">
                {data.cta?.buttons?.primary?.text || 'ເລີ່ມຕົ້ນເລີຍ'}
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link href={data.cta?.buttons?.secondary?.link || '#'}>
              <Button variant="outline" size="lg" className="px-8 py-4 text-lg font-semibold rounded-full border-2 hover:bg-gray-50 transition-all duration-200">
                {data.cta?.buttons?.secondary?.text || 'ຮຽນຮູ້ເພີ່ມເຕີມ'}
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      {data.footer && (
        <footer className="bg-gray-900 text-white py-16 px-4">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
              {/* Company Info */}
              <div className="lg:col-span-2">
                <h3 className="text-2xl font-bold mb-4">{data.footer?.companyName || 'Course Platform'}</h3>
                <p className="text-gray-300 mb-6 leading-relaxed">
                  {data.footer?.description || 'ແພລັດຟອມການຮຽນຮູ້ອອນລາຍທີ່ຄົບຄັນ'}
                </p>
                <div className="space-y-3">
                  <div className="flex items-center">
                    <Phone className="h-5 w-5 mr-3 text-indigo-400" />
                    <span className="text-gray-300">{data.footer?.contact?.phone || '+856 20 5555 5555'}</span>
                  </div>
                  <div className="flex items-center">
                    <Mail className="h-5 w-5 mr-3 text-indigo-400" />
                    <span className="text-gray-300">{data.footer?.contact?.email || 'info@courseplatform.la'}</span>
                  </div>
                  <div className="flex items-center">
                    <MapPin className="h-5 w-5 mr-3 text-indigo-400" />
                    <span className="text-gray-300">{data.footer?.contact?.address || 'ວຽງຈັນ, ລາວ'}</span>
                  </div>
                </div>
              </div>

              {/* Quick Links */}
              <div>
                <h4 className="text-lg font-semibold mb-4">ລິ້ງດ່ວນ</h4>
                <ul className="space-y-2">
                  {data.footer?.quickLinks?.filter(link => link.active).map((link, index) => (
                    <li key={index}>
                      <Link href={link.url} className="text-gray-300 hover:text-white transition-colors">
                        {link.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Social Links */}
              <div>
                <h4 className="text-lg font-semibold mb-4">ຕິດຕາມເຮົາ</h4>
                <div className="flex space-x-4">
                  {data.footer?.socialLinks?.filter(link => link.active).map((social, index) => {
                    const SocialIcon = socialIconMap[social.platform];
                    return (
                      <a
                        key={index}
                        href={social.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-10 h-10 bg-gray-800 rounded-full flex items-center justify-center hover:bg-indigo-600 transition-colors"
                        aria-label={social.label}
                      >
                        {SocialIcon && <SocialIcon className="h-5 w-5" />}
                      </a>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="border-t border-gray-800 pt-8 text-center">
              <p className="text-gray-400">{data.footer.copyright}</p>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
