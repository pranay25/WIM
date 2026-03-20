import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import PageHeader from '../../components/PageHeader';
import { formatCurrency, formatDate } from '../../utils/helpers';

const PENDING_FOR_ROLE = {
  AE: ['Submitted_to_AE'],
  EE: ['Submitted_to_EE'],
  SE: ['Submitted_to_SE'],
  AO: ['Submitted_to_AO'],
  ADMIN: ['Submitted_to_AE', 'Submitted_to_EE', 'Submitted_to_SE', 'Submitted_to_AO'],
};

export default function EstimateView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [estimate, setEstimate] = useState(null);
  const [dopList, setDopList] = useState([]);
  const [budgetHeads, setBudgetHeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [remarks, setRemarks] = useState('');
  const [processing, setProcessing] = useState(false);
  const [aoClearBudgetHeadId, setAoClearBudgetHeadId] = useState('');
  const [sanctionNumber, setSanctionNumber] = useState('');
  const [sanctionDate, setSanctionDate] = useState('');
  const [sanctionFile, setSanctionFile] = useState(null);
  const toast = useToast();

  const loadEstimate = () =>
    api.get(`/estimates/${id}`).then(r => setEstimate(r.data.data)).catch(() => toast.error('Failed to load')).finally(() => setLoading(false));

  useEffect(() => {
    loadEstimate();
    api.get('/dop').then(r => setDopList(r.data.data || [])).catch(() => {});
    api.get('/budget-heads').then(r => setBudgetHeads(r.data.data || [])).catch(() => {});
  }, [id]);

  const canReview = estimate && (PENDING_FOR_ROLE[user?.designation] || []).includes(estimate.approval_status);
  const canAoClear = estimate && estimate.approval_status === 'Submitted_to_AO' && ['AO', 'ADMIN'].includes(user?.designation);
  const canSanctionNow = estimate && estimate.approval_status === 'Cleared_by_AO' && ['AE', 'EE', 'SE', 'ADMIN'].includes(user?.designation);

  const canSanction = (amount) => {
    if (['SE', 'ADMIN'].includes(user?.designation)) return true;
    return dopList.some(d =>
      d.designation === user?.designation &&
      Number(d.minimum_amount) <= Number(amount) &&
      Number(d.maximum_amount) >= Number(amount)
    );
  };

  const getActions = () => {
    if (!estimate) return [];
    const { designation } = user || {};
    const actions = [];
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
    if (action === 'Reject' && !remarks.trim()) {
      toast.error('Please enter remarks before rejecting');
      return;
    }
    setProcessing(true);
    try {
      await api.post(`/estimates/${id}/approve`, { remarks, action });
      toast.success(`Action taken: ${action.replace(/_/g, ' ')}`);
      setRemarks('');
      loadEstimate();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally {
      setProcessing(false);
    }
  };

  const handleAoClear = async () => {
    setProcessing(true);
    try {
      await api.post(`/estimates/${id}/ao-clear`, {
        budget_head_id: aoClearBudgetHeadId || estimate.budget_head_id,
        remarks,
      });
      toast.success('Estimate cleared by AO. Sanctioning authority may now sanction.');
      setRemarks('');
      setAoClearBudgetHeadId('');
      loadEstimate();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally {
      setProcessing(false);
    }
  };

  const handleSanction = async (e) => {
    e.preventDefault();
    if (!sanctionNumber.trim() || !sanctionDate) {
      toast.error('Sanction number and date are required');
      return;
    }
    if (!sanctionFile) {
      toast.error('Please attach Terms & Conditions file (PDF or image)');
      return;
    }
    setProcessing(true);
    try {
      const formData = new FormData();
      formData.append('sanction_number', sanctionNumber);
      formData.append('sanction_date', sanctionDate);
      formData.append('sanction_file', sanctionFile);
      formData.append('remarks', remarks);
      await api.post(`/estimates/${id}/sanction`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Estimate sanctioned. AO may now generate WIM.');
      setSanctionNumber('');
      setSanctionDate('');
      setSanctionFile(null);
      setRemarks('');
      loadEstimate();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally {
      setProcessing(false);
    }
  };

  const downloadPDF = async () => {
    try {
      const res = await api.get(`/estimates/${id}/pdf`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url; a.download = `Estimate_${estimate.estimate_number}.pdf`; a.click();
      URL.revokeObjectURL(url);
    } catch { toast.error('Failed to download PDF'); }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-800"></div></div>;
  if (!estimate) return <div>Estimate not found</div>;

  const A = Number(estimate.grand_total);
  const B = A * 0.10, C = A * 0.10;
  const dismantledTotal = estimate.dismantled_materials?.reduce((s, m) => s + Number(m.line_total), 0) || 0;
  const I = dismantledTotal * 0.10;
  const D = A + B + C + I, F = D * 0.20, G = D + F;
  const tCost = (estimate.dismantled_materials || []).filter(m => m.material_type === 'Transformer').reduce((s, m) => s + Number(m.line_total), 0);
  const lCost = (estimate.dismantled_materials || []).filter(m => m.material_type !== 'Transformer').reduce((s, m) => s + Number(m.line_total), 0);
  const netCost = G - (tCost * 0.5 + lCost * 0.25);

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader
        title={`Estimate: ${estimate.estimate_number}`}
        subtitle={estimate.work_name}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={downloadPDF}>📄 Download PDF</Button>
            <Link to="/estimates"><Button variant="ghost">Back</Button></Link>
          </div>
        }
      />

      {/* Status Banner */}
      <div className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl p-4">
        <StatusBadge status={estimate.approval_status} />
        <span className="text-sm text-gray-600">Prepared by <strong>{estimate.preparer?.first_name} {estimate.preparer?.last_name}</strong> on {formatDate(estimate.date_of_preparation)}</span>
      </div>

      {/* Work Details */}
      <Card>
        <CardHeader><CardTitle>Work Details</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 text-sm">
            {[
              ['Work Name', estimate.work_name],
              ['Work Location', estimate.work_location],
              ['Sub Division', estimate.sub_division],
              ['Work Type', estimate.work_type?.replace(/_/g, ' ')],
              ['Budget Head', `${estimate.budget_head?.budget_head_code} - ${estimate.budget_head?.budget_head_name}`],
              ['Final Budget Head (AO)', estimate.ao_cleared_budget_head ? `${estimate.ao_cleared_budget_head.budget_head_code} - ${estimate.ao_cleared_budget_head.budget_head_name}` : (estimate.ao_cleared_budget_head_id ? '—' : '—')],
              ['Date', formatDate(estimate.date_of_preparation)],
            ].map(([label, value]) => (
              <div key={label}>
                <p className="text-gray-500 text-xs">{label}</p>
                <p className="font-medium mt-0.5">{value}</p>
              </div>
            ))}
            <div>
              <p className="text-gray-500 text-xs">SLD Enclosed</p>
              <p className="font-medium mt-0.5">{estimate.sld_enclosed ? 'Yes' : 'No'}</p>
              {estimate.sld_attachment && (
                <a href={`${window.location.origin.replace('3000', '5000')}${estimate.sld_attachment}`} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline mt-1 inline-block">📎 View SLD Attachment</a>
              )}
            </div>
            {estimate.sanction_number && (
              <div>
                <p className="text-gray-500 text-xs">Sanction No / Date</p>
                <p className="font-medium mt-0.5">{estimate.sanction_number} — {formatDate(estimate.sanction_date)}</p>
                {estimate.sanction_attachment && (
                  <a href={`${window.location.origin.replace('3000', '5000')}${estimate.sanction_attachment}`} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline mt-1 inline-block">📎 Terms & Conditions</a>
                )}
              </div>
            )}
            {estimate.work_description && (
              <div className="col-span-2">
                <p className="text-gray-500 text-xs">Description</p>
                <p className="mt-0.5">{estimate.work_description}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Materials Table */}
      <Card>
        <CardHeader><CardTitle>Material Details</CardTitle></CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-blue-800 text-white">
                {['S.No', 'Material Name', 'Code', 'Unit', 'Quantity', 'Rate (₹)', 'Amount (₹)'].map(h => (
                  <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {estimate.materials?.map((m, i) => (
                <tr key={m.id} className="border-b border-gray-100">
                  <td className="px-4 py-2.5 text-xs">{i + 1}</td>
                  <td className="px-4 py-2.5 text-sm">{m.material?.material_name}</td>
                  <td className="px-4 py-2.5 text-xs font-mono text-blue-700">{m.material?.material_code}</td>
                  <td className="px-4 py-2.5 text-xs">{m.unit_of_measurement}</td>
                  <td className="px-4 py-2.5 text-xs">{Number(m.quantity)}</td>
                  <td className="px-4 py-2.5 text-xs">{formatCurrency(m.issue_rate)}</td>
                  <td className="px-4 py-2.5 text-sm font-semibold">{formatCurrency(m.line_total)}</td>
                </tr>
              ))}
              <tr className="bg-blue-50 font-bold">
                <td colSpan={6} className="px-4 py-2.5 text-right text-sm">Grand Total (A):</td>
                <td className="px-4 py-2.5 text-blue-800 text-base">{formatCurrency(estimate.grand_total)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      {/* JPR5-969 Summary */}
      <Card>
        <CardHeader><CardTitle>Estimate Summary (JPR5-969)</CardTitle></CardHeader>
        <CardContent>
          <div className="bg-gray-50 rounded-lg p-4 font-mono text-sm space-y-1">
            {[
              ['A = New Material Cost', A, ''],
              ['B = Labour Cost (10% of A)', B, 'text-gray-500'],
              ['C = Civil Work (10% of A)', C, 'text-gray-500'],
              ['I = Dismantled Cost (10%)', I, 'text-gray-500'],
              ['D = A + B + C + I', D, 'font-bold'],
              ['F = Overhead (20% of D)', F, 'text-gray-500'],
              ['G = Total Estimate Cost', G, 'font-bold text-blue-800 text-base'],
            ].map(([label, val, cls]) => (
              <div key={label} className={`flex justify-between ${cls}`}>
                <span>{label}</span><span>{formatCurrency(val)}</span>
              </div>
            ))}
            {dismantledTotal > 0 && (
              <>
                <div className="border-t border-gray-300 pt-2 space-y-1">
                  <div className="flex justify-between text-gray-500"><span>Transformer Rebate (50%)</span><span>- {formatCurrency(tCost * 0.5)}</span></div>
                  <div className="flex justify-between text-gray-500"><span>Line Material Rebate (25%)</span><span>- {formatCurrency(lCost * 0.25)}</span></div>
                </div>
                <div className="flex justify-between font-bold text-green-700 text-base border-t border-gray-300 pt-1">
                  <span>Net Estimate Cost</span><span>{formatCurrency(netCost)}</span>
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Approval History */}
      {estimate.approval_remarks?.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Approval History</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {estimate.approval_remarks.map(r => (
                <div key={r.id} className="flex gap-3 items-start">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-800 font-bold text-xs flex-shrink-0">{r.designation}</div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">{r.authority?.first_name} {r.authority?.last_name}</span>
                      <StatusBadge status={r.action_taken} />
                      <span className="text-xs text-gray-400">{formatDate(r.action_date)}</span>
                    </div>
                    {r.remarks && <p className="text-sm text-gray-600 mt-0.5">{r.remarks}</p>}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* AO Clear Panel */}
      {canAoClear && (
        <Card>
          <CardHeader><CardTitle>AO: Clear Estimate & Set Final Budget Head</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-gray-600">Set or change the final budget head for this estimate. This will be used for WIM and all subsequent purposes.</p>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Final Budget Head</label>
              <select
                value={aoClearBudgetHeadId || estimate.budget_head_id}
                onChange={e => setAoClearBudgetHeadId(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
              >
                {budgetHeads.map(h => (
                  <option key={h.id} value={h.id}>{h.budget_head_code} - {h.budget_head_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Remarks</label>
              <textarea value={remarks} onChange={e => setRemarks(e.target.value)} rows={2} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <Button loading={processing} onClick={handleAoClear}>Clear & Confirm Budget Head</Button>
          </CardContent>
        </Card>
      )}

      {/* Sanction Panel (after AO clear) */}
      {canSanctionNow && canSanction(estimate.grand_total) && (
        <Card>
          <CardHeader><CardTitle>Sanction Work (with Terms & Conditions)</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSanction} className="space-y-4">
              <p className="text-sm text-amber-700">Attach the sanction order (PDF or image) containing terms and conditions.</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Sanction Number *</label>
                  <input type="text" value={sanctionNumber} onChange={e => setSanctionNumber(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Sanction Date *</label>
                  <input type="date" value={sanctionDate} onChange={e => setSanctionDate(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" required />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Terms & Conditions Attachment (PDF / Image) *</label>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={e => setSanctionFile(e.target.files[0])} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-blue-50 file:text-blue-700" required />
                {sanctionFile && <p className="text-xs text-green-600 mt-1">Selected: {sanctionFile.name}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Remarks</label>
                <textarea value={remarks} onChange={e => setRemarks(e.target.value)} rows={2} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <Button type="submit" loading={processing}>Sanction Work</Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Approval Action Panel */}
      {canReview && !canAoClear && (
        <Card>
          <CardHeader>
            <CardTitle>Review & Take Action</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className={`rounded-lg p-3 text-sm border ${canSanction(estimate.grand_total) ? 'bg-green-50 border-green-200 text-green-800' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
              {canSanction(estimate.grand_total)
                ? `✓ Forward to AO first; after AO clears, you may sanction with number, date and attachment.`
                : `⚠ Your DOP does not cover this amount (${formatCurrency(estimate.grand_total)}) — please forward to a higher authority`
              }
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Remarks</label>
              <textarea
                value={remarks}
                onChange={e => setRemarks(e.target.value)}
                rows={3}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter remarks (mandatory for rejection)..."
              />
            </div>
            <div className="flex gap-2 flex-wrap">
              {getActions().map(action => (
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
          </CardContent>
        </Card>
      )}
    </div>
  );
}
