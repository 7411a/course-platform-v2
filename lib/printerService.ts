// Printer Service for automatic order printing
export interface PrinterInfo {
  id: string;
  name: string;
  status: 'ready' | 'busy' | 'offline' | 'error';
  type: 'thermal' | 'inkjet' | 'laser';
  paperSize: 'A4' | '80mm' | '58mm';
  connected: boolean;
}

export interface OrderPrintData {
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
}

class PrinterService {
  private static instance: PrinterService;
  private connectedPrinters: PrinterInfo[] = [];
  private autoPrintEnabled = false;

  static getInstance(): PrinterService {
    if (!PrinterService.instance) {
      PrinterService.instance = new PrinterService();
    }
    return PrinterService.instance;
  }

  // ກວດເຊັກເຄື່ອງພິມທີ່ເຊື່ອມຕໍ່
  async detectPrinters(): Promise<PrinterInfo[]> {
    try {
      // Check if USB API is available and permissions are granted
      if ('usb' in navigator) {
        try {
          // Check if USB access is allowed by permissions policy
          const devices = await (navigator as any).usb.getDevices();
          
          const printers: PrinterInfo[] = devices
            .filter((device: any) => this.isPrinterDevice(device))
            .map((device: any, index: number) => ({
              id: device.serialNumber || `printer-${index}`,
              name: device.productName || `Printer ${index + 1}`,
              status: 'ready' as const,
              type: this.detectPrinterType(device),
              paperSize: this.detectPaperSize(device),
              connected: true
            }));

          this.connectedPrinters = printers;
          return printers;
        } catch (usbError: any) {
          // Handle USB permissions or SecurityError specifically
          if (usbError.name === 'SecurityError' || usbError.message?.includes('disallowed by permissions policy')) {
            console.warn('USB access disallowed by permissions policy, falling back to system printer');
          } else {
            console.error('USB device detection error:', usbError);
          }
          // Fall through to system printer fallback
        }
      }

      // Fallback: ກວດເຊັກຜ່ານ system print capabilities (client-side only)
      if (typeof window !== 'undefined' && 'print' in window) {
        this.connectedPrinters = [{
          id: 'system-printer',
          name: 'System Default Printer',
          status: 'ready',
          type: 'inkjet',
          paperSize: 'A4',
          connected: true
        }];
      }

      return this.connectedPrinters;
    } catch (error) {
      console.error('Error detecting printers:', error);
      return [];
    }
  }

  // ກວດເຊັກວ່າເປັນເຄື່ອງພິມຫຼືບໍ່
  private isPrinterDevice(device: any): boolean {
    const printerVendorIds = [
      0x04b8, // Epson
      0x03f0, // HP
      0x04a9, // Canon
      0x04e8, // Samsung
      0x0924, // Zebra
      0x0483, // Thermal printers
    ];
    
    return printerVendorIds.includes(device.vendorId) ||
           (device.productName && 
            /printer|pos|thermal|receipt/i.test(device.productName));
  }

  // ກວດເຊັກປະເພດເຄື່ອງພິມ
  private detectPrinterType(device: any): 'thermal' | 'inkjet' | 'laser' {
    const productName = device.productName?.toLowerCase() || '';
    
    if (/thermal|pos|receipt/i.test(productName)) {
      return 'thermal';
    } else if (/laser/i.test(productName)) {
      return 'laser';
    }
    return 'inkjet';
  }

  // ກວດເຊັກຂະໜາດກະດາດ
  private detectPaperSize(device: any): 'A4' | '80mm' | '58mm' {
    const productName = device.productName?.toLowerCase() || '';
    
    if (/80mm/i.test(productName)) return '80mm';
    if (/58mm/i.test(productName)) return '58mm';
    if (/thermal|pos|receipt/i.test(productName)) return '80mm';
    
    return 'A4';
  }

  // ເປີດ/ປິດການພິມອັດຕະໂນມັດ
  setAutoPrint(enabled: boolean): void {
    this.autoPrintEnabled = enabled;
    localStorage.setItem('autoPrintEnabled', enabled.toString());
  }

  // ກວດເຊັກສະຖານະການພິມອັດຕະໂນມັດ
  isAutoPrintEnabled(): boolean {
    if (typeof window === 'undefined') return false;
    
    const stored = localStorage.getItem('autoPrintEnabled');
    return stored ? stored === 'true' : this.autoPrintEnabled;
  }

  // ພິມຄໍາສັ່ງຊື້
  async printOrder(orderData: OrderPrintData, printerId?: string): Promise<boolean> {
    try {
      const printer = printerId 
        ? this.connectedPrinters.find(p => p.id === printerId)
        : this.connectedPrinters[0];

      if (!printer) {
        throw new Error('ບໍ່ພົບເຄື່ອງພິມທີ່ເຊື່ອມຕໍ່');
      }

      if (printer.type === 'thermal') {
        return await this.printThermalReceipt(orderData, printer);
      } else {
        return await this.printA4Invoice(orderData, printer);
      }
    } catch (error) {
      console.error('Error printing order:', error);
      return false;
    }
  }

  // ພິມໃບຮັບເງິນ thermal
  private async printThermalReceipt(orderData: OrderPrintData, printer: PrinterInfo): Promise<boolean> {
    try {
      const receiptContent = this.generateThermalReceiptContent(orderData);
      
  // ໃຊ້ Web USB API ສໍາລັບ thermal printer
      if ('usb' in navigator && printer.id !== 'system-printer') {
        return await this.sendToThermalPrinter(receiptContent, printer.id);
      }
      
  // Fallback: ໃຊ້ browser print
      return await this.printWithBrowser(receiptContent, '80mm');
    } catch (error) {
      console.error('Error printing thermal receipt:', error);
      return false;
    }
  }

  // ພິມໃບແຈ້ງໜີ້ A4
  private async printA4Invoice(orderData: OrderPrintData, printer: PrinterInfo): Promise<boolean> {
    try {
      const invoiceContent = this.generateA4InvoiceContent(orderData);
      return await this.printWithBrowser(invoiceContent, 'A4');
    } catch (error) {
      console.error('Error printing A4 invoice:', error);
      return false;
    }
  }

  // ສ້າງເນື້ອຫາໃບຮັບເງິນ thermal
  private generateThermalReceiptContent(orderData: OrderPrintData): string {
  const date = new Date(orderData.orderDate).toLocaleString('lo-LA');
    
    return `
      <div style="font-family: monospace; font-size: 12px; width: 80mm; margin: 0; padding: 10px;">
        <div style="text-align: center; font-weight: bold; margin-bottom: 10px;">
          ໃບຮັບເງິນ
        </div>
        <div style="text-align: center; margin-bottom: 10px;">
          Order #${orderData.orderId}
        </div>
        <div style="border-bottom: 1px dashed #000; margin: 10px 0;"></div>
        
  <div style="margin-bottom: 5px;">ວັນທີ: ${date}</div>
  <div style="margin-bottom: 5px;">ລູກຄ້າ: ${orderData.customerName}</div>
  ${orderData.customerPhone ? `<div style="margin-bottom: 5px;">ໂທ: ${orderData.customerPhone}</div>` : ''}
        
        <div style="border-bottom: 1px dashed #000; margin: 10px 0;"></div>
        
        ${orderData.items.map(item => `
          <div style="margin-bottom: 5px;">
            <div>${item.name}</div>
            <div style="display: flex; justify-content: space-between;">
              <span>${item.quantity} x ${item.price.toLocaleString()}</span>
              <span>${item.total.toLocaleString()}</span>
            </div>
          </div>
        `).join('')}
        
        <div style="border-bottom: 1px dashed #000; margin: 10px 0;"></div>
        
        <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
          <span>ລວມຍ່ອຍ:</span>
          <span>${orderData.subtotal.toLocaleString()} ບາດ</span>
        </div>
        ${orderData.tax ? `
          <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
            <span>ພາສີ:</span>
            <span>${orderData.tax.toLocaleString()} ບາດ</span>
          </div>
        ` : ''}
        ${orderData.shipping ? `
          <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
            <span>ຄ່າຈັດສົ່ງ:</span>
            <span>${orderData.shipping.toLocaleString()} ບາດ</span>
          </div>
        ` : ''}
        
        <div style="border-bottom: 1px dashed #000; margin: 10px 0;"></div>
        
        <div style="display: flex; justify-content: space-between; font-weight: bold; font-size: 14px;">
          <span>ລວມທັງຫມົດ:</span>
          <span>${orderData.total.toLocaleString()} ບາດ</span>
        </div>
        
        <div style="margin-top: 10px; text-align: center; font-size: 10px;">
          ການຊໍາລະເງິນ: ${orderData.paymentMethod}
        </div>
        
        ${orderData.notes ? `
          <div style="margin-top: 10px; font-size: 10px;">
            ຫມາຍເຫດ: ${orderData.notes}
          </div>
        ` : ''}
        
        <div style="text-align: center; margin-top: 15px; font-size: 10px;">
          ຂອບໃຈທີ່ໃຊ້ບໍລິການ
        </div>
      </div>
    `;
  }

  // ສ້າງເນື້ອຫາໃບແຈ້ງໜີ້ A4
  private generateA4InvoiceContent(orderData: OrderPrintData): string {
  const date = new Date(orderData.orderDate).toLocaleString('lo-LA');
    
    return `
      <div style="font-family: Arial, sans-serif; padding: 20mm; margin: 0;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h1 style="margin: 0; font-size: 24px;">ໃບແຈ້ງໜີ້</h1>
          <h2 style="margin: 5px 0; font-size: 18px;">Invoice #${orderData.orderId}</h2>
        </div>
        
        <div style="margin-bottom: 20px;">
          <div style="margin-bottom: 10px;"><strong>ວັນທີ:</strong> ${date}</div>
          <div style="margin-bottom: 10px;"><strong>ລູກຄ້າ:</strong> ${orderData.customerName}</div>
          ${orderData.customerPhone ? `<div style="margin-bottom: 10px;"><strong>ໂທລະສັບ:</strong> ${orderData.customerPhone}</div>` : ''}
          ${orderData.customerEmail ? `<div style=\"margin-bottom: 10px;\"><strong>ອີເມວ:</strong> ${orderData.customerEmail}</div>` : ''}
        </div>
        
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
          <thead>
            <tr style="background-color: #f5f5f5;">
              <th style="border: 1px solid #ddd; padding: 10px; text-align: left;">ລາຍການ</th>
              <th style="border: 1px solid #ddd; padding: 10px; text-align: center;">ຈໍານວນ</th>
              <th style="border: 1px solid #ddd; padding: 10px; text-align: right;">ລາຄາຕໍ່ໜ່ວຍ</th>
              <th style="border: 1px solid #ddd; padding: 10px; text-align: right;">ລວມ</th>
            </tr>
          </thead>
          <tbody>
            ${orderData.items.map(item => `
              <tr>
                <td style="border: 1px solid #ddd; padding: 10px;">${item.name}</td>
                <td style="border: 1px solid #ddd; padding: 10px; text-align: center;">${item.quantity}</td>
                <td style="border: 1px solid #ddd; padding: 10px; text-align: right;">${item.price.toLocaleString()} ບາດ</td>
                <td style="border: 1px solid #ddd; padding: 10px; text-align: right;">${item.total.toLocaleString()} ບາດ</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        
        <div style="text-align: right; margin-bottom: 20px;">
          <div style="margin-bottom: 5px;"><strong>ລວມຍ່ອຍ:</strong> ${orderData.subtotal.toLocaleString()} ບາດ</div>
          ${orderData.tax ? `<div style=\"margin-bottom: 5px;\"><strong>ພາສີ:</strong> ${orderData.tax.toLocaleString()} ບາດ</div>` : ''}
          ${orderData.shipping ? `<div style=\"margin-bottom: 5px;\"><strong>ຄ່າຈັດສົ່ງ:</strong> ${orderData.shipping.toLocaleString()} ບາດ</div>` : ''}
          <div style="font-size: 18px; font-weight: bold; border-top: 2px solid #000; padding-top: 10px;">
            <strong>ລວມທັງຫມົດ: ${orderData.total.toLocaleString()} ບາດ</strong>
          </div>
        </div>
        
        <div style="margin-bottom: 10px;"><strong>ວິທີການຊໍາລະເງິນ:</strong> ${orderData.paymentMethod}</div>
        
        ${orderData.notes ? `
          <div style="margin-bottom: 20px;">
            <strong>ຫມາຍເຫດ:</strong><br>
            ${orderData.notes}
          </div>
        ` : ''}
        
        <div style="text-align: center; margin-top: 30px; font-size: 14px; color: #666;">
          ຂອບໃຈທີ່ໃຊ້ບໍລິການ
        </div>
      </div>
    `;
  }

  // ສົ່ງຂໍ້ມູນໄປຫາ thermal printer ຜ່ານ USB
  private async sendToThermalPrinter(content: string, printerId: string): Promise<boolean> {
    try {
      // Implementation ສໍາລັບ thermal printer
      // ໃຊ້ຄໍາສັ່ງ ESC/POS ສໍາລັບ thermal printer
      const commands = this.convertToESCPOS(content);
      
      // ສົ່ງຄໍາສັ່ງໄປຫາ printer ຜ່ານ Web USB
      if ('usb' in navigator) {
        try {
          const devices = await (navigator as any).usb.getDevices();
          const device = devices.find((d: any) => d.serialNumber === printerId);
          
          if (device) {
            await device.open();
            await device.claimInterface(0);
            await device.transferOut(1, commands);
            await device.close();
            return true;
          }
        } catch (usbError: any) {
          if (usbError.name === 'SecurityError' || usbError.message?.includes('disallowed by permissions policy')) {
            console.warn('USB access disallowed by permissions policy for thermal printer');
          } else {
            console.error('USB thermal printer error:', usbError);
          }
          return false;
        }
      }
      
      return false;
    } catch (error) {
      console.error('Error sending to thermal printer:', error);
      return false;
    }
  }

  // ແປງ HTML ເປັນຄໍາສັ່ງ ESC/POS
  private convertToESCPOS(htmlContent: string): Uint8Array {
    // Basic ESC/POS commands
    const commands: number[] = [];
    
    // ເລີ່ມຕົ້ນ printer
    commands.push(0x1B, 0x40); // ESC @
    
    // ເພີ່ມຂໍ້ມູນພື້ນຖານ (simplified)
    const text = htmlContent.replace(/<[^>]*>/g, '').trim();
    for (let i = 0; i < text.length; i++) {
      commands.push(text.charCodeAt(i));
    }
    
    // ຕັດກະດາດ
    commands.push(0x1D, 0x56, 0x42, 0x00);
    
    return new Uint8Array(commands);
  }

  // ພິມຜ່ານ browser
  private async printWithBrowser(content: string, paperSize: string): Promise<boolean> {
    try {
      // ກວດສອບວ່າຢູ່ໃນ browser environment ຫຼືບໍ່
      if (typeof window === 'undefined') {
        console.log('printWithBrowser: Not available in server environment');
        return false;
      }
      
      const printWindow = window.open('', '_blank', 'width=800,height=600');
      if (!printWindow) return false;
      
      const css = paperSize === 'A4' ? `
        @page { size: A4; margin: 0; }
        body { margin: 0; }
      ` : `
        @page { size: 80mm auto; margin: 0; }
        body { margin: 0; width: 80mm; }
      `;
      
      printWindow.document.write(`
        <html>
          <head>
            <title>Print Order</title>
            <style>${css}</style>
          </head>
          <body>
            ${content}
          </body>
        </html>
      `);
      
      printWindow.document.close();
      
  // ລໍຖ້າໃຫ້ໂຫຼດແລ້ວຈຶ່ງພິມ
      await new Promise(resolve => {
        printWindow.onload = resolve;
        setTimeout(resolve, 500); // fallback
      });
      
      printWindow.print();
      printWindow.close();
      
      return true;
    } catch (error) {
      console.error('Error printing with browser:', error);
      return false;
    }
  }

  // ຮັບການແຈ້ງເຕືອນເມື່ອມີຄໍາສັ່ງຊື້ໃໝ່
  async onNewOrder(orderData: OrderPrintData): Promise<void> {
    if (!this.isAutoPrintEnabled()) return;
    
    const success = await this.printOrder(orderData);
    
    if (success) {
      console.log(`Order ${orderData.orderId} printed successfully`);
      
      // ແຈ້ງເຕືອນຜູ້ໃຊ້ (client-side only)
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        new Notification('ພິມຄໍາສັ່ງຊື້ສໍາເລັດ', {
          body: `ຄໍາສັ່ງຊື້ #${orderData.orderId} ຖືກພິມຮຽບຮ້ອຍແລ້ວ`,
          icon: '/favicon.ico'
        });
      }
    } else {
      console.error(`Failed to print order ${orderData.orderId}`);
      
      // ແຈ້ງເຕືອນຂໍ້ຜິດພາດ (client-side only)
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        new Notification('ພິມຄໍາສັ່ງຊື້ລ້ມເຫຼວ', {
          body: `ບໍ່ສາມາດພິມຄໍາສັ່ງຊື້ #${orderData.orderId} ໄດ້`,
          icon: '/favicon.ico'
        });
      }
    }
  }

  // ເຊື່ອມຕໍ່ເຄື່ອງພິມໃໝ່
  async connectPrinter(): Promise<boolean> {
    try {
      if ('usb' in navigator) {
        try {
          const device = await (navigator as any).usb.requestDevice({
            filters: [
              { classCode: 7 }, // Printer class
            ]
          });
          
          if (device) {
            const printerInfo: PrinterInfo = {
              id: device.serialNumber || `printer-${Date.now()}`,
              name: device.productName || 'Unknown Printer',
              status: 'ready',
              type: this.detectPrinterType(device),
              paperSize: this.detectPaperSize(device),
              connected: true
            };
            
            this.connectedPrinters.push(printerInfo);
            return true;
          }
        } catch (usbError: any) {
          if (usbError.name === 'SecurityError' || usbError.message?.includes('disallowed by permissions policy')) {
            console.warn('USB access disallowed by permissions policy for printer connection');
          } else {
            console.error('USB printer connection error:', usbError);
          }
          return false;
        }
      }
      
      return false;
    } catch (error) {
      console.error('Error connecting printer:', error);
      return false;
    }
  }

  // ຂໍສິດ notification
  async requestNotificationPermission(): Promise<boolean> {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }
    return false;
  }

  // ໄດ້ຮັບລາຍການເຄື່ອງພິມທີ່ເຊື່ອມຕໍ່
  getConnectedPrinters(): PrinterInfo[] {
    return this.connectedPrinters;
  }

  // ຕັດການເຊື່ອມຕໍ່ເຄື່ອງພິມ
  disconnectPrinter(printerId: string): void {
    this.connectedPrinters = this.connectedPrinters.filter(p => p.id !== printerId);
  }
}

export const printerService = PrinterService.getInstance();
