import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/FormField';
import PageHeader from '../../components/PageHeader';
import StatusBadge from '../../components/ui/StatusBadge';
import { formatCurrency, formatDate } from '../../utils/helpers';

export default function WorksReport() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [subDiv, setSubDiv] = useState('');
  const toast = useToast();

  const fetch = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reports/works-by-subdivision', { params: { sub_division: subDiv || undefined } });
      setData(res.data.data);
    } catch { toast.error('Failed'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  return (
    <div>
      <PageHeader title="Works by Sub Division" />
      <div className="flex gap-3 mb-4">
        <Input value={subDiv} onChange={e => setSubDiv(e.target.value)} placeholder="Filter by sub division..." className="w-48" />
        <button onClick={fetch} className="px-4 py-2 bg-blue-800 text-white rounded-lg text-sm">Filter</button>
      </div>
      <Card>
        {loading ? <div className="p-8 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-800 mx-auto"></div></div> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-blue-800 text-white">
                  {['Estimate No', 'Work Name', 'Sub Division', 'Budget Head', 'Amount', 'Date', 'Status', 'WIM'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map(est => (
                  <tr key={est.id} className="border-b border-gray-100 hover:bg-blue-50">
                    <td className="px-4 py-2.5 text-xs font-mono text-blue-700">{est.estimate_number}</td>
                    <td className="px-4 py-2.5 text-sm max-w-xs truncate">{est.work_name}</td>
                    <td className="px-4 py-2.5 text-xs">{est.sub_division}</td>
                    <td className="px-4 py-2.5 text-xs">{est.budget_head?.budget_head_code}</td>
                    <td className="px-4 py-2.5 text-xs font-semibold">{formatCurrency(est.grand_total)}</td>
                    <td className="px-4 py-2.5 text-xs">{formatDate(est.date_of_preparation)}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={est.approval_status} /></td>
                    <td className="px-4 py-2.5 text-xs">{est.wim_records?.length > 0 ? <span className="text-green-600 font-semibold">✓ {est.wim_records[0]?.full_wim_number}</span> : '-'}</td>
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
