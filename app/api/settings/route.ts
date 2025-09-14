import { NextResponse } from 'next/server';
import { productionDb } from '@/lib/productionDb';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    // โหลด settings จาก MySQL database
    const dbSettings = await productionDb.readSettings();
    
    // Default settings สำหรับ public API
    const settings = {
      siteName: dbSettings.siteName || "Course Platform",
      siteDescription: dbSettings.siteDescription || "ສູນກາງການຮຽນຮູ້ທີ່ທັນສະໄໝ",
      logoUrl: dbSettings.logoImage || null,
      currency: "LAK",
      locale: "lo_LA",
      theme: dbSettings.theme || {
        primaryColor: "#6366f1",
        secondaryColor: "#8b5cf6",
        accentColor: "#06b6d4"
      },
      features: {
        notifications: true,
        darkMode: dbSettings.theme?.darkMode || false,
        analytics: true
      },
      social: {
        facebook: "https://facebook.com/coursehubpro",
        instagram: "https://instagram.com/coursehubpro",
        youtube: "https://youtube.com/coursehubpro"
      },
      contact: {
        phone: dbSettings.phone || "+856 20 12345678",
        email: dbSettings.contactEmail || "info@coursehubpro.com",
        address: dbSettings.address || "ວຽງຈັນ, ລາວ"
      }
    };

    const res = NextResponse.json(settings, { status: 200 });
    res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.headers.set('Pragma', 'no-cache');
    res.headers.set('Expires', '0');
    return res;
  } catch (error) {
    console.error('Settings API error:', error);
    
    // Fallback settings if database fails
    const fallbackSettings = {
      siteName: "Course Platform",
      siteDescription: "ສູນກາງການຮຽນຮູ້ທີ່ທັນສະໄໝ",
      logoUrl: null,
      currency: "LAK",
      locale: "lo_LA",
      theme: {
        primaryColor: "#6366f1",
        secondaryColor: "#8b5cf6",
        accentColor: "#06b6d4"
      },
      features: {
        notifications: true,
        darkMode: false,
        analytics: true
      },
      social: {
        facebook: "https://facebook.com/coursehubpro",
        instagram: "https://instagram.com/coursehubpro",
        youtube: "https://youtube.com/coursehubpro"
      },
      contact: {
        phone: "+856 20 12345678",
        email: "info@coursehubpro.com",
        address: "ວຽງຈັນ, ລາວ"
      }
    };
    
    return NextResponse.json(fallbackSettings, { status: 200 });
  }
}
