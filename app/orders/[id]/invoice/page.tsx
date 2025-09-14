'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowLeft, Printer } from 'lucide-react';

interface InvoiceData {
  invoiceId: string;
  issuedAt: string;
  order: { id: string; status: string; amount: number; currency: string; paymentMethod: string; createdAt: string };
  customer: { id: string; name: string; email: string } | null;
  item: { id: string; title: string; price: number } | null;
  organization: { name: string; email: string; phone: string; address: string; siteUrl: string };
}

export default function InvoicePage() {
  const router = useRouter();
  const params = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [invoice, setInvoice] = useState<InvoiceData | null>(null);

  useEffect(() => {
    const fetchInvoice = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) { router.replace('/login'); return; }

        const res = await fetch(`/api/orders/${params.id}/invoice`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!res.ok) {
          if (res.status === 401) { router.replace('/login'); return; }
          setError('ໂຫຼດໃບຮັບເງິນບໍ່ສໍາເລັດ');
          setLoading(false);
          return;
        }
        const data = await res.json();
        setInvoice(data.invoice);
      } catch (e) {
        console.error(e);
        setError('ເກີດຂໍ້ຜິດພາດ');
      } finally {
        setLoading(false);
      }
    };
    fetchInvoice();
  }, [params.id, router]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) return <div className="p-6 text-center">ກຳລັງໂຫຼດ...</div>;
  if (error) return <div className="p-6 text-center text-red-600">{error}</div>;
  if (!invoice) return null;

  const createdAt = new Date(invoice.order.createdAt);
  const issuedAt = new Date(invoice.issuedAt);

  return (
    <div className="max-w-3xl mx-auto p-6 print:p-0">
      <div className="flex justify-between items-center mb-4 print:hidden">
        <Button variant="outline" onClick={() => router.back()} className="active:scale-95"><ArrowLeft className="w-4 h-4 mr-1"/>ກັບ</Button>
        <Button onClick={handlePrint} className="active:scale-95"><Printer className="w-4 h-4 mr-1"/>ພິມໃບຮັບເງິນ</Button>
      </div>

      <Card className="shadow-xl">
        <CardContent className="p-8">
          {/* Header */}
          <div className="flex items-start justify-between border-b pb-6 mb-6">
            <div>
              <h1 className="text-2xl font-bold">{invoice.organization.name}</h1>
              <p className="text-gray-600">{invoice.organization.address}</p>
              <p className="text-gray-600">{invoice.organization.phone} · {invoice.organization.email}</p>
              <p className="text-gray-600">{invoice.organization.siteUrl}</p>
            </div>
            <div className="text-right">
              <h2 className="text-xl font-semibold">ໃບຮັບເງິນ</h2>
              <p className="text-sm text-gray-600">ເລກທີ: {invoice.invoiceId}</p>
              <p className="text-sm text-gray-600">ອອກເມື່ອ: {issuedAt.toLocaleString('lo-LA')}</p>
            </div>
          </div>

          {/* Bill To / Order Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <h3 className="font-semibold mb-2">ຜູ້ຈ່າຍເງິນ</h3>
              <p>{invoice.customer?.name || '-'}</p>
              <p className="text-gray-600">{invoice.customer?.email || ''}</p>
            </div>
            <div className="md:text-right">
              <h3 className="font-semibold mb-2">ຄໍາສັ່ງຊື້</h3>
              <p>ໝາຍເລກ: #{invoice.order.id.slice(-8)}</p>
              <p className="text-gray-600">ວັນທີສັ່ງຊື້: {createdAt.toLocaleString('lo-LA')}</p>
              <p className="text-gray-600">ວິທີຊໍາລະເງິນ: {invoice.order.paymentMethod}</p>
              <p className="text-gray-600">ສະຖານະ: {invoice.order.status}</p>
            </div>
          </div>

          {/* Items */}
          <div className="border rounded-md overflow-hidden mb-6">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left p-3">ລາຍການ</th>
                  <th className="text-right p-3">ລາຄາ</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-3">{invoice.item?.title || 'ຄອສຮຽນ'}</td>
                  <td className="p-3 text-right">{invoice.order.currency === 'THB' ? '฿' : '₭'}{Number(invoice.order.amount || invoice.item?.price || 0).toLocaleString()}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="flex justify-end">
            <div className="w-full md:w-1/2">
              <div className="flex justify-between py-2">
                <span className="text-gray-600">ຍອດລວມ</span>
                <span className="font-semibold">{invoice.order.currency === 'THB' ? '฿' : '₭'}{Number(invoice.order.amount || invoice.item?.price || 0).toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <p className="mt-8 text-sm text-gray-600">ໃບຮັບເງິນນີ້ຖືກສ້າງໂດຍລະບົບອັດຕະໂນມັດ ບໍ່ຈໍາເປັນຕ້ອງມີລາຍເຊັນ</p>
        </CardContent>
      </Card>

      <style jsx global>{`
        @media print {
          body { background: white; }
          .print\:hidden { display: none !important; }
          .print\:p-0 { padding: 0 !important; }
          .shadow-xl { box-shadow: none !important; }
          nav, footer { display: none !important; }
        }
      `}</style>
    </div>
  );
}
