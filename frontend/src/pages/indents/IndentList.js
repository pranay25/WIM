import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import PageHeader from '../../components/PageHeader';
import { formatDate } from '../../utils/helpers';

export default function IndentList() {
  const [indents, setIndents] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const toast = useToast();

  const fetch = async () => {
    try {
      const res = await api.get('/indents');
      setIndents(res.data.data);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const handleSubmit = async (id) => {
    try {
      await api.post(`/indents/${id}/submit`);
      toast.success('Indent submitted to AE for review');
      fetch();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const handleApprove = async (id) => {
    const remarks = prompt('Enter approval remarks (optional):');
    if (remarks === null) return;
    try {
      await api.post(`/indents/${id}/approve`, { remarks });
      toast.success('Indent approved');
      fetch();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const handleSubmitToACOS = async (id) => {
    try {
      await api.post(`/indents/${id}/submit-to-acos`);
      toast.success('Indent submitted to ACOS');
      fetch();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const handleReject = async (id) => {
    const remarks = prompt('Enter rejection reason:');
    if (!remarks) return;
    try {
      await api.post(`/indents/${id}/reject`, { remarks });
      toast.success('Indent rejected');
      fetch();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  return (
    <div>
      <PageHeader title="Material Indents"
        actions={['JE', 'AE'].includes(user?.designation) && <Link to="/indents/new"><Button>+ New Indent</Button></Link>}
      />
      <Card>
        {loading ? <div className="p-8 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-800 mx-auto"></div></div> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-blue-800 text-white">
                  {['Indent No', 'WIM Number', 'Work Name', 'Sub Division', 'Date', 'Status', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {indents.map(ind => (
                  <tr key={ind.id} className="border-b border-gray-100 hover:bg-blue-50">
                    <td className="px-4 py-2.5 text-xs font-mono font-bold text-blue-700">{ind.indent_number}</td>
                    <td className="px-4 py-2.5 text-xs font-mono">{ind.wim?.full_wim_number}</td>
                    <td className="px-4 py-2.5 text-sm max-w-xs truncate">{ind.wim?.work_name}</td>
                    <td className="px-4 py-2.5 text-xs">{ind.sub_division}</td>
                    <td className="px-4 py-2.5 text-xs">{formatDate(ind.indent_date)}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={ind.indent_status} /></td>
                    <td className="px-4 py-2.5">
                      <div className="flex gap-2">
                        {ind.indent_status === 'Draft' && user?.designation === 'JE' && (
                          <Button size="sm" onClick={() => handleSubmit(ind.id)}>Submit to AE</Button>
                        )}
                        {ind.indent_status === 'Submitted_to_AE' && user?.designation === 'AE' && (
                          <>
                            <Button size="sm" onClick={() => handleApprove(ind.id)}>Approve</Button>
                            <Button size="sm" variant="secondary" onClick={() => handleReject(ind.id)}>Reject</Button>
                          </>
                        )}
                        {ind.indent_status === 'Approved_by_AE' && user?.designation === 'AE' && (
                          <Button size="sm" onClick={() => handleSubmitToACOS(ind.id)}>Submit to ACOS</Button>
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
