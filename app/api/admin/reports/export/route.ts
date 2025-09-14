import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

// Admin verification
function isAdmin(authHeader?: string | null) {
  if (!authHeader) return false;
  try {
    const token = authHeader.replace('Bearer ', '');
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-super-secret-key-for-course-platform-2024') as any;
    return decoded.role === 'ADMIN';
  } catch {
    return false;
  }
}

// Generate CSV content for Excel
function generateCSV(data: any) {
  const { salesData, categoryData, topProducts, summary } = data;
  
  let csv = 'Analytics Report\n\n';
  
  // Summary
  csv += 'Summary\n';
  csv += 'Metric,Value\n';
  csv += `Total Revenue,${summary.totalRevenue}\n`;
  csv += `Total Orders,${summary.totalOrders}\n`;
  csv += `Average Order Value,${summary.avgOrderValue}\n\n`;
  
  // Sales Data
  csv += 'Daily Sales\n';
  csv += 'Date,Revenue,Orders\n';
  salesData.forEach((row: any) => {
    csv += `${row.date},${row.revenue},${row.orders}\n`;
  });
  csv += '\n';
  
  // Category Data
  csv += 'Category Performance\n';
  csv += 'Category,Percentage\n';
  categoryData.forEach((row: any) => {
    csv += `${row.name},${row.value}%\n`;
  });
  csv += '\n';
  
  // Top Products
  csv += 'Top Products\n';
  csv += 'Product Name,Sales,Revenue,Category\n';
  topProducts.forEach((product: any) => {
    csv += `"${product.name}",${product.sales},${product.revenue},"${product.category}"\n`;
  });
  
  return csv;
}

// Generate HTML content for PDF
function generateHTML(data: any) {
  const { salesData, categoryData, topProducts, summary, dateRange } = data;
  
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Analytics Report</title>
      <style>
        body { font-family: 'Sarabun', Arial, sans-serif; margin: 20px; }
        .header { text-align: center; margin-bottom: 30px; }
        .summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 30px; }
        .card { border: 1px solid #ddd; padding: 15px; border-radius: 5px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f5f5f5; }
        .text-right { text-align: right; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>ລາຍງານການວິເຄາະ</h1>
        <p>ຊ່ວງເວລາ: ${dateRange}</p>
        <p>ວັນທີ່ສ້າງລາຍງານ: ${new Date().toLocaleDateString('lo-LA')}</p>
      </div>
      
      <div class="summary">
        <div class="card">
          <h3>ລາຍໄດ້ລວມ</h3>
          <h2>${new Intl.NumberFormat('lo-LA', { style: 'currency', currency: 'THB' }).format(summary.totalRevenue)}</h2>
        </div>
        <div class="card">
          <h3>ຈຳນວນຄຳສັ່ງຊື້</h3>
          <h2>${summary.totalOrders}</h2>
        </div>
        <div class="card">
          <h3>ມູນຄ່າເຉລີ່ຍຕໍ່ຄຳສັ່ງຊື້</h3>
          <h2>${new Intl.NumberFormat('lo-LA', { style: 'currency', currency: 'THB' }).format(summary.avgOrderValue)}</h2>
        </div>
      </div>

      <h3>ຍອດຂາຍລາຍວັນ</h3>
      <table>
        <thead>
          <tr><th>ວັນທີ</th><th>ລາຍໄດ້</th><th>ຈຳນວນຄຳສັ່ງຊື້</th></tr>
        </thead>
        <tbody>
          ${salesData.map((row: any) => `
            <tr>
              <td>${new Date(row.date).toLocaleDateString('lo-LA')}</td>
              <td class="text-right">${new Intl.NumberFormat('lo-LA', { style: 'currency', currency: 'THB' }).format(row.revenue)}</td>
              <td class="text-right">${row.orders}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <h3>ປະສິດທິພາບຕາມໝວດໝູ່</h3>
      <table>
        <thead>
          <tr><th>ໝວດໝູ່</th><th>ເປີເຊັນ</th></tr>
        </thead>
        <tbody>
          ${categoryData.map((row: any) => `
            <tr>
              <td>${row.name}</td>
              <td class="text-right">${row.value}%</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <h3>ສິນຄ້າຂາຍດີ</h3>
      <table>
        <thead>
          <tr><th>ຊື່ສິນຄ້າ</th><th>ຍອດຂາຍ</th><th>ລາຍໄດ້</th><th>ໝວດໝູ່</th></tr>
        </thead>
        <tbody>
          ${topProducts.map((product: any) => `
            <tr>
              <td>${product.name}</td>
              <td class="text-right">${product.sales}</td>
              <td class="text-right">${new Intl.NumberFormat('lo-LA', { style: 'currency', currency: 'THB' }).format(product.revenue)}</td>
              <td>${product.category}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </body>
    </html>
  `;
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!isAdmin(authHeader)) {
      return NextResponse.json({ error: 'ບໍ່ໄດ້ຮັບອະນຸຍາດ' }, { status: 401 });
    }

    const { type, data } = await request.json();

    if (type === 'excel') {
      const csvContent = generateCSV(data);
      
      // For Excel, we'll return CSV format with proper headers
      return new NextResponse(csvContent, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="analytics-report-${new Date().toISOString().split('T')[0]}.csv"`
        }
      });
    } else if (type === 'pdf') {
      const htmlContent = generateHTML(data);
      
      // For PDF, we'll return HTML that can be converted to PDF on the client side
      // In a real app, you'd use a library like puppeteer or jsPDF
      return new NextResponse(htmlContent, {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Disposition': `attachment; filename="analytics-report-${new Date().toISOString().split('T')[0]}.html"`
        }
      });
    } else {
      return NextResponse.json({ error: 'ປະເພດການສົ່ງອອກບໍ່ຖືກຕ້ອງ' }, { status: 400 });
    }
  } catch (error) {
    console.error('Export error:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດໃນການສົ່ງອອກຂໍ້ມູນ' }, { status: 500 });
  }
}
