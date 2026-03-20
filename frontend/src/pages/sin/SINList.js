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

export default function SINList() {
  const [sins, setSins] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const toast = useToast();

  const fetch = async () => {
    try { const res = await api.get('/sin'); setSins(res.data.data); }
    catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const handleDebit = async (id) => {
    try {
      await api.post(`/sin/${id}/debit`);
      toast.success('Budget debit processed');
      fetch();
    } catch { toast.error('Failed to process debit'); }
  };

  const downloadPDF = async (id, number) => {
    try {
      const res = await api.get(`/sin/${id}/pdf`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url; a.download = `SIN_${number}.pdf`; a.click();
      URL.revokeObjectURL(url);
    } catch { toast.error('Download failed'); }
  };

  return (
    <div>
      <PageHeader title="Store Issue Notes (SIN)"
        actions={user?.designation === 'ACOS' && <Link to="/sin/new"><Button>+ New SIN</Button></Link>}
      />
      <Card>
        {loading ? <div className="p-8 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-800 mx-auto"></div></div> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-blue-800 text-white">
                  {['SIN No', 'WIM Number', 'Work Name', 'Date', 'Total Amount', 'Debit Status', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sins.map(s => (
                  <tr key={s.id} className="border-b border-gray-100 hover:bg-blue-50">
                    <td className="px-4 py-2.5 text-xs font-mono font-bold text-blue-700">{s.sin_number}</td>
                    <td className="px-4 py-2.5 text-xs font-mono">{s.wim?.full_wim_number}</td>
                    <td className="px-4 py-2.5 text-sm max-w-xs truncate">{s.wim?.work_name}</td>
                    <td className="px-4 py-2.5 text-xs">{formatDate(s.issue_date)}</td>
                    <td className="px-4 py-2.5 text-sm font-bold text-blue-800">{formatCurrency(s.total_issue_amount)}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={s.budget_debit_status} /></td>
                    <td className="px-4 py-2.5">
                      <div className="flex gap-1">
                        <Button variant="secondary" size="sm" onClick={() => downloadPDF(s.id, s.sin_number)}>📄 PDF</Button>
                        {s.budget_debit_status === 'Pending' && user?.designation === 'AO' && (
                          <Button variant="success" size="sm" onClick={() => handleDebit(s.id)}>Process Debit</Button>
                        )}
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
