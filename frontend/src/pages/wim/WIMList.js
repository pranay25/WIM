import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import PageHeader from '../../components/PageHeader';
import { formatCurrency, formatDate } from '../../utils/helpers';

export default function WIMList() {
  const [wims, setWims] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const toast = useToast();

  useEffect(() => {
    api.get('/wim').then(r => setWims(r.data.data)).catch(() => toast.error('Failed to load WIM records')).finally(() => setLoading(false));
  }, []);

  const downloadPDF = async (id, wimNo) => {
    try {
      const res = await api.get(`/wim/${id}/pdf`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url; a.download = `WIM_${wimNo.replace(/\//g, '_')}.pdf`; a.click();
      URL.revokeObjectURL(url);
    } catch { toast.error('Failed to download'); }
  };

  return (
    <div>
      <PageHeader title="WIM Register"
        subtitle="Work Identification Memory records"
        actions={['AO', 'ADMIN'].includes(user?.designation) && <Link to="/wim/new"><Button>+ Generate WIM</Button></Link>}
      />

      <Card>
        {loading ? (
          <div className="p-8 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-800 mx-auto"></div></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-blue-800 text-white">
                  {['WIM Number', 'Work Name', 'Sub Div', 'Sanction No', 'Sanction Date', 'Amount', 'Status', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {wims.map(w => (
                  <tr key={w.id} className="border-b border-gray-100 hover:bg-blue-50">
                    <td className="px-4 py-2.5 text-xs font-mono font-bold text-blue-700">{w.full_wim_number}</td>
                    <td className="px-4 py-2.5 text-sm max-w-xs truncate">{w.work_name}</td>
                    <td className="px-4 py-2.5 text-xs">{w.sub_division_code}</td>
                    <td className="px-4 py-2.5 text-xs">{w.sanction_number || '—'}</td>
                    <td className="px-4 py-2.5 text-xs">{formatDate(w.date_of_sanction)}</td>
                    <td className="px-4 py-2.5 text-sm font-bold text-blue-800">{formatCurrency(w.sanctioned_amount)}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={w.wim_status} /></td>
                    <td className="px-4 py-2.5">
                      <div className="flex gap-1">
                        <Button variant="secondary" size="sm" onClick={() => downloadPDF(w.id, w.full_wim_number)}>📄 PDF</Button>
                      </div>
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
