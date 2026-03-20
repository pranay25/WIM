import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/ui/Card';
import PageHeader from '../../components/PageHeader';
import StatusBadge from '../../components/ui/StatusBadge';
import { formatCurrency, formatDate } from '../../utils/helpers';

export default function PendingApprovalsReport() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    api.get('/reports/pending-approvals').then(r => setData(r.data.data)).catch(() => toast.error('Failed')).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHeader title="Pending Approvals" subtitle={`${data.length} estimates pending your action`} />
      <Card>
        {loading ? <div className="p-8 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-800 mx-auto"></div></div> : data.length === 0 ? (
          <div className="p-12 text-center text-gray-400"><span className="text-4xl block mb-2">✓</span>No pending approvals</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-blue-800 text-white">
                  {['Estimate No', 'Work Name', 'Sub Division', 'Budget Head', 'Amount', 'Prepared By', 'Date', 'Status', 'Action'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map(est => (
                  <tr key={est.id} className="border-b border-gray-100 hover:bg-blue-50">
                    <td className="px-4 py-2.5 text-xs font-mono text-blue-700">{est.estimate_number}</td>
                    <td className="px-4 py-2.5 text-sm max-w-xs truncate font-medium">{est.work_name}</td>
                    <td className="px-4 py-2.5 text-xs">{est.sub_division}</td>
                    <td className="px-4 py-2.5 text-xs">{est.budget_head?.budget_head_code}</td>
                    <td className="px-4 py-2.5 text-sm font-bold text-blue-800">{formatCurrency(est.grand_total)}</td>
                    <td className="px-4 py-2.5 text-xs">{est.preparer?.first_name} {est.preparer?.last_name}</td>
                    <td className="px-4 py-2.5 text-xs">{formatDate(est.date_of_preparation)}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={est.approval_status} /></td>
                    <td className="px-4 py-2.5">
                      <Link to={`/estimates/${est.id}`} className="text-xs bg-blue-800 text-white px-3 py-1.5 rounded hover:bg-blue-700">Review</Link>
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
