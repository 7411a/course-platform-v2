'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { printerService } from '@/lib/printerService';
import { useToast } from '@/hooks/use-toast';
import { Printer, Bell } from 'lucide-react';

interface PrintJob {
  id: string;
  orderId: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  items: {
    name: string;
    quantity: number;
    price: number;
    total: number;
  }[];
  subtotal: number;
  tax?: number;
  shipping?: number;
  total: number;
  paymentMethod: string;
  orderDate: string;
  notes?: string;
  status: 'pending' | 'printed' | 'failed';
  createdAt: string;
  printedAt?: string;
}

export default function AutoPrintMonitor() {
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [lastCheck, setLastCheck] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const { toast } = useToast();

  // Define functions before they are used in useEffect
  const startMonitoring = useCallback(() => {
    if (isMonitoring) {
      console.log('AutoPrintMonitor: Already monitoring, skipping start');
      return;
    }
    
    console.log('AutoPrintMonitor: Starting print job monitoring');
    setIsMonitoring(true);
    
  // ກວດສອບທຸກ 10 ວິນາທີ
    const interval = setInterval(async () => {
      await checkForNewPrintJobs();
    }, 10000);

  // ເກັບ interval ID ໃນ window ເພື່ອໃຫ້ສາມາດ clear ໄດ້
    (window as any).printMonitorInterval = interval;
  }, [isMonitoring]); // Add dependency array

  const stopMonitoring = useCallback(() => {
    console.log('AutoPrintMonitor: Stopping monitoring');
    setIsMonitoring(false);
    
    // Clear any existing intervals
    if ((window as any).printMonitorInterval) {
      clearInterval((window as any).printMonitorInterval);
      (window as any).printMonitorInterval = null;
    }
    
    // Also clear any possible multiple intervals
    for (let i = 1; i < 99999; i++) {
      clearInterval(i);
    }
  }, []); // No dependencies needed for cleanup function

  const checkForNewPrintJobs = async () => {
    try {
      // Double-check admin status before each API call
      const userRole = localStorage.getItem('userRole');
      const token = localStorage.getItem('token');
      const adminToken = localStorage.getItem('adminToken');
      
      const isCurrentlyAdmin = (userRole === 'admin' || userRole === 'ADMIN') && (!!token || !!adminToken);
      
      if (!isCurrentlyAdmin) {
        console.log('AutoPrintMonitor: Stopping - user is not admin');
        stopMonitoring();
        return;
      }

      // Check if user is still admin from state
      if (!isAdmin) {
        return;
      }

      // ກວດສອບວ່າເປີດການພິມອັດຕະໂນມັດຫຼືບໍ່
      if (!printerService.isAutoPrintEnabled()) {
        return;
      }

      // ດຶງວຽກພິມທີ່ລໍຖ້າດຳເນີນການ
      const apiToken = token || adminToken;
      if (!apiToken) {
        console.warn('AutoPrintMonitor: No valid token available - stopping monitor');
        stopMonitoring();
        return;
      }
      
      const response = await fetch('/api/admin/print-queue?status=pending', {
        headers: {
          'Authorization': `Bearer ${apiToken}`
        }
      });

      if (!response.ok) {
        if (response.status === 401) {
          console.warn('AutoPrintMonitor: Unauthorized access to print queue API - stopping monitor');
          stopMonitoring();
        } else {
          console.error('AutoPrintMonitor: Print queue API error:', response.status, response.statusText);
        }
        return;
      }

      const data = await response.json();
      const pendingJobs = data.printJobs || [];

  // ກວດສອບການເຊື່ອມຕໍ່ເຄື່ອງພິມ
      const connectedPrinters = await printerService.detectPrinters();
      if (connectedPrinters.length === 0) {
  return; // ບໍ່ມີເຄື່ອງພິມເຊື່ອມຕໍ່
      }

  // ພິມວຽກທີ່ລໍຖ້າດຳເນີນການ
      for (const job of pendingJobs) {
        await processPrintJob(job);
        
  // ໜ່ວງເວລາເລັກນ້ອຍລະຫວ່າງວຽກ
        await new Promise(resolve => setTimeout(resolve, 2000));
      }

      setLastCheck(new Date().toISOString());

    } catch (error) {
      console.error('Error checking for print jobs:', error);
    }
  };

  const processPrintJob = async (job: PrintJob) => {
    try {
      const orderData = {
        orderId: job.orderId,
        customerName: job.customerName,
        customerPhone: job.customerPhone,
        customerEmail: job.customerEmail,
        items: job.items,
        subtotal: job.subtotal,
        tax: job.tax,
        shipping: job.shipping,
        total: job.total,
        paymentMethod: job.paymentMethod,
        orderDate: job.orderDate,
        notes: job.notes
      };

      const success = await printerService.printOrder(orderData);
      
      // ອັບເດດສະຖານະວຽກພິມ
      const updateToken = localStorage.getItem('token') || localStorage.getItem('adminToken');
      if (!updateToken) {
        console.error('No token available for updating print job status');
        return;
      }
      
      await fetch('/api/admin/print-queue', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${updateToken}`
        },
        body: JSON.stringify({
          action: 'updateStatus',
          jobId: job.id,
          status: success ? 'printed' : 'failed',
          error: success ? undefined : 'ການພິມອັດຕະໂນມັດລ້ມເຫຼວ'
        })
      });

      if (success) {
        // ສະແດງການແຈ້ງເຕືອນເມື່ອພິມສຳເລັດ
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('ພິມໃບຮັບເງິນສຳເລັດ', {
            body: `ໃບຮັບເງິນຄຳສັ່ງຊື້ #${job.orderId} ຖືກພິມອັດຕະໂນມັດແລ້ວ`,
            icon: '/favicon.ico',
            tag: `print-${job.id}`
          });
        }

        // ສະແດງ toast notification
        toast({
          title: "ພິມອັດຕະໂນມັດສຳເລັດ",
          description: `ໃບຮັບເງິນ #${job.orderId} ຖືກພິມຮຽບຮ້ອຍແລ້ວ`,
        });

        console.log(`✅ Auto-printed order ${job.orderId}`);
      } else {
        console.error(`❌ Failed to auto-print order ${job.orderId}`);
        
        // ສະແດງການແຈ້ງເຕືອນເມື່ອພິມລ້ມເຫຼວ
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('ພິມໃບຮັບເງິນລ້ມເຫຼວ', {
            body: `ບໍ່ສາມາດພິມໃບຮັບເງິນ #${job.orderId} ໄດ້ ກະລຸນາກວດສອບເຄື່ອງພິມ`,
            icon: '/favicon.ico',
            tag: `print-error-${job.id}`
          });
        }
      }

    } catch (error) {
      console.error('Error processing print job:', error);
      
      // อัปเดตสถานะเป็น failed
      const failedToken = localStorage.getItem('token') || localStorage.getItem('adminToken');
      if (!failedToken) {
        console.error('No token available for updating failed print job status');
        return;
      }
      
      await fetch('/api/admin/print-queue', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${failedToken}`
        },
        body: JSON.stringify({
          action: 'updateStatus',
          jobId: job.id,
          status: 'failed',
          error: String(error)
        })
      });
    }
  };

  // Check if user is admin on component mount
  useEffect(() => {
    const checkUserRole = () => {
      if (typeof window === 'undefined') return false;
      
      const userRole = localStorage.getItem('userRole');
      const token = localStorage.getItem('token');
      const adminToken = localStorage.getItem('adminToken');
      
      const isCurrentlyAdmin = (userRole === 'admin' || userRole === 'ADMIN') && (!!token || !!adminToken);
      
      console.log('AutoPrintMonitor render check:', `userRole: ${userRole}, isCurrentlyAdmin: ${isCurrentlyAdmin}`);
      
      setIsAdmin(isCurrentlyAdmin);
      return isCurrentlyAdmin;
    };

    const adminStatus = checkUserRole();
    
    if (adminStatus) {
      console.log('AutoPrintMonitor: Starting monitoring for verified admin user');
      startMonitoring();
    } else {
      console.log('AutoPrintMonitor: User is not admin, monitoring will not start');
    }
    
    return () => {
      stopMonitoring();
    };
  }, []); // Remove startMonitoring from dependencies

  // Component ນີ້ບໍ່ແສດງ UI ແຕ່ເຮັດວຽກພາຍຫຼັງ
  // Only render for admin users
  if (!isAdmin) {
    return null;
  }

  return (
    <div className="hidden">
      {/* Auto Print Monitor - ເຮັດວຽກພາຍຫຼັງ */}
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Printer className="h-3 w-3" />
        <span>Auto Print Monitor</span>
        {isMonitoring && (
          <>
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span>Active</span>
          </>
        )}
        {lastCheck && (
          <span>Last check: {new Date(lastCheck).toLocaleTimeString('lo-LA')}</span>
        )}
      </div>
    </div>
  );
}

// Component ສຳລັບສະແດງສະຖານະການພິມໃນໜ້າ admin
export function PrintStatusIndicator() {
  const [autoPrintEnabled, setAutoPrintEnabled] = useState(false);
  const [connectedPrinters, setConnectedPrinters] = useState(0);

  useEffect(() => {
    checkPrintStatus();
    
  // ກວດສອບສະຖານະທຸກ 30 ວິນາທີ
    const interval = setInterval(checkPrintStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const checkPrintStatus = async () => {
    try {
      setAutoPrintEnabled(printerService.isAutoPrintEnabled());
      
      const printers = await printerService.detectPrinters();
      setConnectedPrinters(printers.length);
    } catch (error) {
      console.error('Error checking print status:', error);
    }
  };

  return (
    <div className="flex items-center gap-2 text-sm">
      <Printer className="h-4 w-4" />
      <span>
        {autoPrintEnabled ? 'ການພິມອັດຕະໂນມັດ: ເປີດ' : 'ການພິມອັດຕະໂນມັດ: ປິດ'}
      </span>
      <span className="text-muted-foreground">
        ({connectedPrinters} ເຄື່ອງພິມ)
      </span>
      {autoPrintEnabled && connectedPrinters > 0 && (
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <span className="text-green-600 text-xs">ພ້ອມໃຊ້ງານ</span>
        </div>
      )}
    </div>
  );
}
