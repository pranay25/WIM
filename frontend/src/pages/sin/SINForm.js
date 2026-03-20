import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { FormField, Input, Select } from '../../components/ui/FormField';
import PageHeader from '../../components/PageHeader';
import { formatCurrency, formatDateInput } from '../../utils/helpers';

const EMPTY_MAT = () => ({
  _id: Date.now() + Math.random(),
  material_id: '',
  material_name: '',
  unit_of_measurement: '',
  estimate_quantity: 0,
  already_issued: 0,
  remaining_quantity: 0,
  issued_quantity: '',
  rate_at_issue: 0,
  amount: 0,
  current_stock: 0,
});

export default function SINForm() {
  const navigate = useNavigate();
  const toast = useToast();

  const [wims, setWims] = useState([]);
  const [users, setUsers] = useState([]);
  const [indents, setIndents] = useState([]);
  const [selectedWim, setSelectedWim] = useState(null);
  const [estimateMaterials, setEstimateMaterials] = useState([]); // materials from WIM's estimate
  const [form, setForm] = useState({
    wim_id: '',
    indent_id: '',
    issued_to: '',
    issue_date: formatDateInput(new Date()),
    remarks: '',
  });
  const [materials, setMaterials] = useState([EMPTY_MAT()]);
  const [saving, setSaving] = useState(false);
  const [loadingMaterials, setLoadingMaterials] = useState(false);

  useEffect(() => {
    api.get('/wim', { params: { status: 'Active,Partial' } }).then(r => setWims(r.data.data || []));
    api.get('/users').then(r => setUsers(r.data.data.filter(u => ['JE', 'AE', 'EE', 'AO', 'SE', 'ACOS', 'ADMIN'].includes(u.designation))));
  }, []);

  const handleWimChange = async (id) => {
    const wim = wims.find(w => w.id === parseInt(id));
    setSelectedWim(wim || null);
    setForm(f => ({ ...f, wim_id: id }));
    setMaterials([EMPTY_MAT()]);
    setEstimateMaterials([]);

    if (!id) return;

    setLoadingMaterials(true);
    try {
      const res = await api.get(`/wim/${id}/estimate-materials`);
      setEstimateMaterials(res.data.data || []);
      // Load indents for this WIM
      const indentsRes = await api.get('/indents', { params: { wim_id: id } });
      setIndents(indentsRes.data.data?.filter(i => i.indent_status === 'Submitted_to_ACOS') || []);
    } catch {
      toast.error('Failed to load WIM materials');
    } finally {
      setLoadingMaterials(false);
    }
  };

  const selectMaterial = (idx, matId) => {
    if (!matId) {
      const updated = [...materials];
      updated[idx] = EMPTY_MAT();
      setMaterials(updated);
      return;
    }
    const mat = estimateMaterials.find(m => String(m.material_id) === String(matId));
    if (!mat) return;
    const updated = [...materials];
    updated[idx] = {
      ...updated[idx],
      material_id: mat.material_id,
      material_name: mat.material_name,
      unit_of_measurement: mat.unit_of_measurement,
      estimate_quantity: mat.estimate_quantity,
      already_issued: mat.already_issued,
      remaining_quantity: mat.remaining_quantity,
      rate_at_issue: mat.rate,
      current_stock: mat.current_stock,
      issued_quantity: '',
      amount: 0,
    };
    setMaterials(updated);
  };

  const updateQty = (idx, qty) => {
    const updated = [...materials];
    const num = Number(qty);
    updated[idx] = {
      ...updated[idx],
      issued_quantity: qty,
      amount: num * Number(updated[idx].rate_at_issue),
    };
    setMaterials(updated);
  };

  const total = materials.reduce((s, m) => s + Number(m.amount || 0), 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validMats = materials.filter(m => m.material_id && Number(m.issued_quantity) > 0);
    if (validMats.length === 0) {
      toast.error('Add at least one material with a quantity');
      return;
    }
    // Validate quantities
    for (const m of validMats) {
      if (Number(m.issued_quantity) > m.remaining_quantity) {
        toast.error(`Quantity for "${m.material_name}" (${m.issued_quantity}) exceeds remaining balance (${m.remaining_quantity})`);
        return;
      }
    }
    setSaving(true);
    try {
      const res = await api.post('/sin', {
        ...form,
        wim_id: parseInt(form.wim_id),
        indent_id: form.indent_id ? parseInt(form.indent_id) : null,
        issued_to: parseInt(form.issued_to),
        materials: validMats.map(m => ({
          material_id: m.material_id,
          issued_quantity: Number(m.issued_quantity),
          unit_of_measurement: m.unit_of_measurement,
        })),
      });
      toast.success(`${res.data.data.sin_number} issued successfully`);
      navigate('/sin');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create SIN');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader title="New Store Issue Note (SIN)" subtitle="Issue materials against WIM estimate" />
      <form onSubmit={handleSubmit} className="space-y-6">

        {/* Issue Details */}
        <Card>
          <CardHeader><CardTitle>Issue Details</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="WIM Number" required>
                <Select value={form.wim_id} onChange={e => handleWimChange(e.target.value)} required>
                  <option value="">Select Active / Partial WIM...</option>
                  {wims.map(w => (
                    <option key={w.id} value={w.id}>
                      {w.full_wim_number} — {w.work_name} [{w.wim_status}]
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Against Indent (Optional)">
                <Select value={form.indent_id} onChange={e => setForm({ ...form, indent_id: e.target.value })}>
                  <option value="">Direct Issue (no indent)</option>
                  {indents.map(i => (
                    <option key={i.id} value={i.id}>{i.indent_number}</option>
                  ))}
                </Select>
              </FormField>

              {selectedWim && (
                <div className={`col-span-2 rounded p-3 text-sm border ${selectedWim.wim_status === 'Partial' ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-green-50 border-green-200 text-green-800'}`}>
                  {selectedWim.wim_status === 'Partial' ? '⚡ Partial WIM' : '✓ Active WIM'} | Sanctioned: {formatCurrency(selectedWim.sanctioned_amount)}
                  {loadingMaterials && <span className="ml-2 text-xs animate-pulse">Loading materials...</span>}
                </div>
              )}

              <FormField label="Issued To" required>
                <Select value={form.issued_to} onChange={e => setForm({ ...form, issued_to: e.target.value })} required>
                  <option value="">Select recipient...</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>{u.first_name} {u.last_name} ({u.designation})</option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Issue Date" required>
                <Input type="date" value={form.issue_date} onChange={e => setForm({ ...form, issue_date: e.target.value })} required />
              </FormField>

              <FormField label="Remarks" className="col-span-2">
                <Input value={form.remarks} onChange={e => setForm({ ...form, remarks: e.target.value })} />
              </FormField>
            </div>
          </CardContent>
        </Card>

        {/* Materials */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Materials to Issue</CardTitle>
              <Button type="button" size="sm" onClick={() => setMaterials([...materials, EMPTY_MAT()])} disabled={!form.wim_id || estimateMaterials.length === 0}>
                + Add Row
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {!form.wim_id ? (
              <div className="px-6 py-8 text-center text-gray-400 text-sm">Please select a WIM first to load available materials</div>
            ) : estimateMaterials.length === 0 && !loadingMaterials ? (
              <div className="px-6 py-8 text-center text-amber-600 text-sm">No materials found in this WIM's estimate</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 border-b">
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-600">S.No</th>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-600">Material (from Estimate)</th>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-600">Unit</th>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-600">Est. Qty</th>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-600">Already Issued</th>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-600 text-green-700">Remaining</th>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-600">In Store</th>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-600">Issue Qty</th>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-600">Rate</th>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-600">Amount</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {materials.map((m, idx) => {
                      const exceedsRemaining = m.material_id && Number(m.issued_quantity) > m.remaining_quantity;
                      const exceedsStock = m.material_id && Number(m.issued_quantity) > m.current_stock;
                      return (
                        <tr key={m._id} className={`border-b ${exceedsRemaining ? 'bg-red-50' : ''}`}>
                          <td className="px-4 py-2 text-xs text-gray-500">{idx + 1}</td>
                          <td className="px-4 py-2">
                            <Select
                              value={m.material_id || ''}
                              onChange={e => selectMaterial(idx, e.target.value)}
                              className="min-w-[200px]"
                            >
                              <option value="">Select material...</option>
                              {estimateMaterials.map(mat => (
                                <option
                                  key={mat.material_id}
                                  value={mat.material_id}
                                  disabled={mat.remaining_quantity <= 0}
                                >
                                  {mat.material_code} — {mat.material_name}
                                  {mat.remaining_quantity <= 0 ? ' (Fully Issued)' : ''}
                                </option>
                              ))}
                            </Select>
                          </td>
                          <td className="px-4 py-2 text-xs">{m.unit_of_measurement || '-'}</td>
                          <td className="px-4 py-2 text-xs">{m.material_id ? m.estimate_quantity : '-'}</td>
                          <td className="px-4 py-2 text-xs text-amber-700">{m.material_id ? m.already_issued : '-'}</td>
                          <td className="px-4 py-2 text-xs font-semibold text-green-700">{m.material_id ? m.remaining_quantity : '-'}</td>
                          <td className="px-4 py-2 text-xs">
                            {m.material_id && (
                              <span className={m.current_stock < 1 ? 'text-red-600 font-semibold' : 'text-gray-600'}>
                                {m.current_stock}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2 w-28">
                            <Input
                              type="number"
                              value={m.issued_quantity}
                              onChange={e => updateQty(idx, e.target.value)}
                              min="0"
                              step="0.001"
                              max={m.remaining_quantity || undefined}
                              className={exceedsRemaining ? 'border-red-500' : ''}
                              disabled={!m.material_id}
                            />
                            {exceedsRemaining && (
                              <p className="text-xs text-red-600 mt-0.5">Exceeds estimate balance!</p>
                            )}
                            {!exceedsRemaining && exceedsStock && (
                              <p className="text-xs text-amber-600 mt-0.5">Exceeds store stock!</p>
                            )}
                          </td>
                          <td className="px-4 py-2 text-xs font-semibold">{m.material_id ? formatCurrency(m.rate_at_issue) : '-'}</td>
                          <td className="px-4 py-2 text-sm font-semibold text-blue-700">{m.material_id ? formatCurrency(m.amount) : '-'}</td>
                          <td className="px-4 py-2">
                            <button
                              type="button"
                              onClick={() => setMaterials(materials.filter((_, i) => i !== idx))}
                              className="text-red-400 hover:text-red-600 text-lg"
                            >
                              &times;
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-blue-50 border-t-2">
                      <td colSpan={9} className="px-4 py-2.5 text-sm font-bold text-right">Total Issue Amount:</td>
                      <td className="px-4 py-2.5 text-base font-bold text-blue-800">{formatCurrency(total)}</td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button type="submit" loading={saving}>Issue Materials (Create SIN)</Button>
          <Button type="button" variant="secondary" onClick={() => navigate('/sin')}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}
