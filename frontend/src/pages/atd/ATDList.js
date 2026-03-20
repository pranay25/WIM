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

export default function ATDList() {
  const [atds, setAtds] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const toast = useToast();

  const fetch = async () => {
    try { const res = await api.get('/atd'); setAtds(res.data.data); }
    catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const updateStatus = async (id, status) => {
    try {
      await api.put(`/atd/${id}`, { atd_status: status });
      toast.success('ATD status updated');
      fetch();
    } catch { toast.error('Failed to update'); }
  };

  return (
    <div>
      <PageHeader title="ATD Register"
        actions={user?.designation === 'AO' && <Link to="/atd/new"><Button>+ New ATD</Button></Link>}
      />
      <Card>
        {loading ? <div className="p-8 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-800 mx-auto"></div></div> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-blue-800 text-white">
                  {['ATD No', 'Supplier', 'Date', 'ATD Amount', 'SRN Amount', 'Payment Status', 'Remaining', 'Status', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {atds.map(a => (
                  <tr key={a.id} className="border-b border-gray-100 hover:bg-blue-50">
                    <td className="px-4 py-2.5 text-xs font-mono font-bold text-blue-700">{a.atd_number}</td>
                    <td className="px-4 py-2.5 text-sm">{a.supplier_name}</td>
                    <td className="px-4 py-2.5 text-xs">{formatDate(a.atd_date)}</td>
                    <td className="px-4 py-2.5 text-sm font-bold">{formatCurrency(a.atd_amount)}</td>
                    <td className="px-4 py-2.5 text-xs">{formatCurrency(a.srn_total_amount)}</td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={a.payment_status === 'Complete_Paid' ? 'Complete_Paid' : a.payment_status === 'Partially_Paid' ? 'Partially_Paid' : a.atd_status} />
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      {a.payment_status === 'Partially_Paid' && <span className="text-amber-700 font-semibold">{formatCurrency(a.remaining_balance)}</span>}
                      {a.payment_status === 'Complete_Paid' && <span className="text-green-600">—</span>}
                      {a.payment_status !== 'Partially_Paid' && a.payment_status !== 'Complete_Paid' && '—'}
                    </td>
                    <td className="px-4 py-2.5"><StatusBadge status={a.atd_status} /></td>
                    <td className="px-4 py-2.5">
                      <div className="flex gap-1">
                        {a.atd_status === 'Received' && user?.designation === 'ACOS' && (
                          <Button size="sm" variant="success" onClick={() => updateStatus(a.id, 'Verified_by_ACOS')}>Verify</Button>
                        )}
                        {a.atd_status === 'Verified_by_ACOS' && user?.designation === 'AO' && (
                          <Button size="sm" variant="success" onClick={() => updateStatus(a.id, 'Booked_by_AO')}>Book</Button>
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
