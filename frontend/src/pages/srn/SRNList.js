import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import PageHeader from '../../components/PageHeader';
import { formatCurrency, formatDate } from '../../utils/helpers';

export default function SRNList() {
  const [srns, setSrns] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    api.get('/srn').then(r => setSrns(r.data.data)).catch(() => toast.error('Failed to load')).finally(() => setLoading(false));
  }, []);

  const downloadPDF = async (id, number) => {
    try {
      const res = await api.get(`/srn/${id}/pdf`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url; a.download = `SRN_${number}.pdf`; a.click();
      URL.revokeObjectURL(url);
    } catch { toast.error('Download failed'); }
  };

  return (
    <div>
      <PageHeader title="Store Receive Notes (SRN)"
        actions={<Link to="/srn/new"><Button>+ New SRN</Button></Link>}
      />
      <Card>
        {loading ? <div className="p-8 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-800 mx-auto"></div></div> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-blue-800 text-white">
                  {['SRN No', 'Supplier', 'Invoice No', 'Date', 'Total Amount', 'Received By', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {srns.map(s => (
                  <tr key={s.id} className="border-b border-gray-100 hover:bg-blue-50">
                    <td className="px-4 py-2.5 text-xs font-mono font-bold text-blue-700">{s.srn_number}</td>
                    <td className="px-4 py-2.5 text-sm">{s.supplier_name}</td>
                    <td className="px-4 py-2.5 text-xs">{s.invoice_number}</td>
                    <td className="px-4 py-2.5 text-xs">{formatDate(s.receive_date)}</td>
                    <td className="px-4 py-2.5 text-sm font-bold text-green-700">{formatCurrency(s.total_amount)}</td>
                    <td className="px-4 py-2.5 text-xs">{s.receiver?.first_name} {s.receiver?.last_name}</td>
                    <td className="px-4 py-2.5">
                      <Button variant="secondary" size="sm" onClick={() => downloadPDF(s.id, s.srn_number)}>📄 PDF</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
