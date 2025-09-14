import type { Metadata, Viewport } from "next";
import { Inter, Kanit, Prompt } from "next/font/google";
import "./globals.css";
import ChunkReload from "@/components/ChunkReload";
import ThemeLoader from "@/components/ThemeLoader";
import Header from "@/components/Header";
import AutoPrintMonitor from "@/components/admin/AutoPrintMonitor";
import { CurrencyProvider } from "@/contexts/CurrencyContext";
import { NotificationProvider } from "@/contexts/NotificationContext";
import NotificationContainer from "@/components/notifications/NotificationContainer";
import { ToastWrapper } from "@/components/ui/toast-wrapper";

// Modern font combinations
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: 'swap',
});

const kanit = Kanit({
  variable: "--font-kanit",
  subsets: ["latin", "thai"],
  weight: ["300", "400", "500", "600", "700"],
  display: 'swap',
});

const prompt = Prompt({
  variable: "--font-prompt", 
  subsets: ["latin", "thai"],
  weight: ["300", "400", "500", "600", "700"],
  display: 'swap',
});

export const metadata: Metadata = {
  title: "CourseHub Pro - ສູນກາງການຮຽນຮູ້ທີ່ທັນສະໄໝ",
  description: "ແພລດຟອມການຮຽນຮູ້ອອນໄລນ໌ທີ່ທັນສະໄໝ ສຳລັບການພັດທະນາທັກສະແລະຄວາມຮູ້",
  keywords: "ຄອດສ໌ອອນໄລນ່, ການຮຽນຮູ້, ທັກສະ, ການພັດທະນາ",
  authors: [{ name: "CourseHub Pro Team" }],
  creator: "CourseHub Pro",
  publisher: "CourseHub Pro",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'),
  openGraph: {
    title: "CourseHub Pro - ສູນກາງການຮຽນຮູ້ທີ່ທັນສະໄໝ",
    description: "ແພລດຟອມການຮຽນຮູ້ອອນໄລນ໌ທີ່ທັນສະໄໝ ສຳລັບການພັດທະນາທັກສະແລະຄວາມຮູ້",
    type: "website",
    locale: "lo_LA",
    siteName: "CourseHub Pro",
  },
  twitter: {
    card: "summary_large_image",
    title: "CourseHub Pro - ສູນກາງການຮຽນຮູ້ທີ່ທັນສະໄໝ",
    description: "ແພລດຟອມການຮຽນຮູ້ອອນໄລນ໌ທີ່ທັນສະໄໝ ສຳລັບການພັດທະນາທັກສະແລະຄວາມຮູ້",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="light">
      <head>
        <meta charSet="utf-8" />
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Lao:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body
        className={`${inter.variable} ${kanit.variable} ${prompt.variable} antialiased bg-gradient-to-br from-slate-50 via-white to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-indigo-900 transition-colors duration-300`}
      >
        <ThemeLoader />
        <ChunkReload />
        
        <NotificationProvider>
          <CurrencyProvider>
            <ToastWrapper>
              <Header />
              <AutoPrintMonitor />
              <main className="min-h-screen">
                {children}
              </main>
              <NotificationContainer />
            </ToastWrapper>
          </CurrencyProvider>
        </NotificationProvider>

        <ChunkReload />
        <ThemeLoader />
      </body>
    </html>
  );
}
