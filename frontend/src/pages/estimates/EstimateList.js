import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import PageHeader from '../../components/PageHeader';
import { formatCurrency, formatDate } from '../../utils/helpers';

// Statuses that each role can act on
const PENDING_FOR_ROLE = {
  AE: ['Submitted_to_AE'],
  EE: ['Submitted_to_EE'],
  SE: ['Submitted_to_SE'],
  AO: ['Submitted_to_AO'],
  ADMIN: ['Submitted_to_AE', 'Submitted_to_EE', 'Submitted_to_SE', 'Submitted_to_AO'],
};

export default function EstimateList() {
  const [estimates, setEstimates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [approvalModal, setApprovalModal] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [processing, setProcessing] = useState(false);
  const [dopList, setDopList] = useState([]);
  const { user } = useAuth();
  const toast = useToast();

  const fetchEstimates = async () => {
    try {
      const res = await api.get('/estimates');
      setEstimates(res.data.data);
    } catch {
      toast.error('Failed to load estimates');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEstimates();
    api.get('/dop').then(r => setDopList(r.data.data || [])).catch(() => {});
  }, []);

  const handleSubmit = async (id) => {
    try {
      await api.post(`/estimates/${id}/submit`);
      toast.success('Estimate submitted to AE for review');
      fetchEstimates();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit');
    }
  };

  // Can this user act on this estimate?
  const canReview = (est) => {
    const statuses = PENDING_FOR_ROLE[user?.designation] || [];
    return statuses.includes(est.approval_status);
  };

  // Does the current user have DOP authority to sanction the given amount?
  const canSanction = (amount) => {
    if (['SE', 'ADMIN'].includes(user?.designation)) return true;
    return dopList.some(d =>
      d.designation === user?.designation &&
      Number(d.minimum_amount) <= Number(amount) &&
      Number(d.maximum_amount) >= Number(amount)
    );
  };

  // Get the ordered list of action buttons for the approval modal
  const getActions = (est) => {
    const { designation } = user || {};
    const actions = [];

    // New workflow: Must forward to AO before sanctioning
    if (['AE', 'EE', 'SE', 'ADMIN'].includes(designation)) {
      actions.push({ id: 'Forward_to_AO', label: '→ Forward to AO (required before sanction)', variant: 'primary' });
    }
    if (designation === 'AE' || designation === 'ADMIN') {
      actions.push({ id: 'Forward_to_EE', label: '→ Forward to EE', variant: 'primary' });
    }
    if (designation !== 'SE') {
      actions.push({ id: 'Forward_to_SE', label: '↑ Refer to SE', variant: 'secondary' });
    }
    actions.push({ id: 'Reject', label: '✕ Reject', variant: 'danger' });

    return actions;
  };

  const handleAction = async (action) => {
    setProcessing(true);
    try {
      await api.post(`/estimates/${approvalModal.id}/approve`, { remarks, action });
      toast.success(`Action taken: ${action.replace(/_/g, ' ')}`);
      setApprovalModal(null);
      setRemarks('');
      fetchEstimates();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to process');
    } finally {
      setProcessing(false);
    }
  };

  const downloadPDF = async (id, number) => {
    try {
      const res = await api.get(`/estimates/${id}/pdf`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url; a.download = `Estimate_${number}.pdf`; a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download PDF');
    }
  };

  return (
    <div>
      <PageHeader
        title="Work Estimates"
        subtitle={`${estimates.length} estimates total`}
        actions={
          ['JE', 'ADMIN'].includes(user?.designation) &&
          <Link to="/estimates/new"><Button>+ New Estimate</Button></Link>
        }
      />

      <Card>
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-800 mx-auto"></div>
          </div>
        ) : estimates.length === 0 ? (
          <div className="p-12 text-center text-gray-400">No estimates found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-blue-800 text-white">
                  {['Est. No', 'Work Name', 'Sub Division', 'Budget Head', 'Grand Total', 'Date', 'Status', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {estimates.map(est => (
                  <tr key={est.id} className="border-b border-gray-100 hover:bg-blue-50">
                    <td className="px-4 py-2.5 text-xs font-mono font-bold text-blue-700">
                      <Link to={`/estimates/${est.id}`} className="hover:underline">{est.estimate_number}</Link>
                    </td>
                    <td className="px-4 py-2.5 text-sm max-w-xs truncate font-medium">{est.work_name}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-600">{est.sub_division}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-600">{est.budget_head?.budget_head_code}</td>
                    <td className="px-4 py-2.5 text-sm font-bold text-blue-800">{formatCurrency(est.grand_total)}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-600">{formatDate(est.date_of_preparation)}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={est.approval_status} /></td>
                    <td className="px-4 py-2.5">
                      <div className="flex gap-1 flex-wrap">
                        <Link to={`/estimates/${est.id}`}>
                          <Button variant="ghost" size="sm">View</Button>
                        </Link>
                        {est.approval_status === 'Draft' && ['JE', 'ADMIN'].includes(user?.designation) && (
                          <>
                            <Link to={`/estimates/${est.id}/edit`}>
                              <Button variant="outline" size="sm">Edit</Button>
                            </Link>
                            <Button size="sm" onClick={() => handleSubmit(est.id)}>Submit</Button>
                          </>
                        )}
                        {canReview(est) && (
                          <Button variant="success" size="sm" onClick={() => { setApprovalModal(est); setRemarks(''); }}>
                            Review
                          </Button>
                        )}
                        <Button variant="secondary" size="sm" onClick={() => downloadPDF(est.id, est.estimate_number)}>
                          📄 PDF
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Approval Modal */}
      <Modal open={!!approvalModal} onClose={() => setApprovalModal(null)} title={`Review Estimate: ${approvalModal?.estimate_number}`} size="lg">
        {approvalModal && (
          <div className="space-y-4">
            {/* Estimate summary */}
            <div className="bg-gray-50 rounded-lg p-4 text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-500">Work Name:</span>
                <span className="font-semibold">{approvalModal.work_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Sub Division:</span>
                <span>{approvalModal.sub_division}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Grand Total (A):</span>
                <span className="font-bold text-blue-800 text-base">{formatCurrency(approvalModal.grand_total)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Prepared By:</span>
                <span>{approvalModal.preparer?.first_name} {approvalModal.preparer?.last_name} ({approvalModal.preparer?.designation})</span>
              </div>
            </div>

            {/* DOP authority indicator */}
            <div className={`rounded-lg p-3 text-sm border ${canSanction(approvalModal.grand_total) ? 'bg-green-50 border-green-200 text-green-800' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
              {canSanction(approvalModal.grand_total)
                ? `✓ Forward to AO first; after AO clears, you may sanction with number, date and attachment.`
                : `⚠ Your DOP does not cover this amount (${formatCurrency(approvalModal.grand_total)}) — please forward to a higher authority`
              }
            </div>

            {/* Approval history */}
            {approvalModal.approval_remarks?.length > 0 && (
              <div>
                <p className="text-sm font-semibold text-gray-700 mb-2">Approval History</p>
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {approvalModal.approval_remarks.map(r => (
                    <div key={r.id} className="bg-blue-50 rounded p-2 text-xs">
                      <span className="font-semibold">{r.designation}</span>
                      {' — '}
                      <span className="text-green-700 font-medium">{r.action_taken?.replace(/_/g, ' ')}</span>
                      {r.remarks && <span className="text-gray-600"> | {r.remarks}</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Remarks */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Remarks</label>
              <textarea
                value={remarks}
                onChange={e => setRemarks(e.target.value)}
                rows={3}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter remarks (required for rejection)..."
              />
            </div>

            {/* Action buttons */}
            <div className="flex gap-2 justify-end flex-wrap">
              <Button variant="secondary" onClick={() => setApprovalModal(null)}>Cancel</Button>
              {getActions(approvalModal).map(action => (
                <Button
                  key={action.id}
                  variant={action.variant}
                  loading={processing}
                  onClick={() => handleAction(action.id)}
                >
                  {action.label}
                </Button>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
