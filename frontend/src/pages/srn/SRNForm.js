import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { FormField, Input, Select, Textarea } from '../../components/ui/FormField';
import PageHeader from '../../components/PageHeader';
import { formatCurrency, formatDateInput } from '../../utils/helpers';

const EMPTY_MAT = () => ({ _id: Date.now() + Math.random(), material_id: '', material_name: '', unit_of_measurement: '', received_quantity: '', rate: '', line_total: 0, search: '' });

export default function SRNForm() {
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ supplier_name: '', invoice_number: '', invoice_date: formatDateInput(new Date()), receive_date: formatDateInput(new Date()), remarks: '' });
  const [rateListMaterials, setRateListMaterials] = useState([]);
  const [materials, setMaterials] = useState([EMPTY_MAT()]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/store-rates').then(r => setRateListMaterials(r.data.data || [])).catch(() => setRateListMaterials([]));
  }, []);

  const selectMaterial = (idx, mat) => {
    if (!mat) return;
    const updated = [...materials];
    const rate = mat.current_rates?.[0]?.current_rate || mat.issue_rate;
    updated[idx] = { ...updated[idx], material_id: mat.id, material_name: mat.material_name, unit_of_measurement: mat.unit_of_measurement, rate, search: mat.material_name, line_total: Number(updated[idx].received_quantity || 0) * Number(rate) };
    setMaterials(updated);
  };

  const updateMaterial = (idx, field, value) => {
    const updated = [...materials];
    updated[idx] = { ...updated[idx], [field]: value };
    if (field === 'received_quantity' || field === 'rate') {
      const q = field === 'received_quantity' ? Number(value) : Number(updated[idx].received_quantity);
      const r = field === 'rate' ? Number(value) : Number(updated[idx].rate);
      updated[idx].line_total = q * r;
    }
    setMaterials(updated);
  };

  const total = materials.reduce((s, m) => s + Number(m.line_total || 0), 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validMats = materials.filter(m => m.material_id);
    if (validMats.length === 0) { toast.error('Add at least one material'); return; }
    setSaving(true);
    try {
      const res = await api.post('/srn', { ...form, materials: validMats.map(m => ({ material_id: m.material_id, received_quantity: Number(m.received_quantity), unit_of_measurement: m.unit_of_measurement, rate: Number(m.rate) })) });
      toast.success(`${res.data.data.srn_number} created. Inventory updated.`);
      navigate('/srn');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader title="New Store Receive Note (SRN)" subtitle="Record material received from supplier" />
      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader><CardTitle>Receipt Details</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Supplier Name" required>
                <Input value={form.supplier_name} onChange={e => setForm({ ...form, supplier_name: e.target.value })} required />
              </FormField>
              <FormField label="Invoice Number" required>
                <Input value={form.invoice_number} onChange={e => setForm({ ...form, invoice_number: e.target.value })} required />
              </FormField>
              <FormField label="Invoice Date" required>
                <Input type="date" value={form.invoice_date} onChange={e => setForm({ ...form, invoice_date: e.target.value })} required />
              </FormField>
              <FormField label="Receive Date" required>
                <Input type="date" value={form.receive_date} onChange={e => setForm({ ...form, receive_date: e.target.value })} required />
              </FormField>
              <FormField label="Remarks" className="col-span-2">
                <Input value={form.remarks} onChange={e => setForm({ ...form, remarks: e.target.value })} />
              </FormField>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Materials Received</CardTitle>
              <Button type="button" size="sm" onClick={() => setMaterials([...materials, EMPTY_MAT()])}>+ Add Row</Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b">
                    {['S.No', 'Material', 'Unit', 'Qty Received', 'Rate (₹)', 'Amount (₹)', ''].map(h => (
                      <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold text-gray-600">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {materials.map((m, idx) => (
                    <tr key={m._id} className="border-b border-gray-100">
                      <td className="px-4 py-2 text-xs">{idx + 1}</td>
                      <td className="px-4 py-2">
                        <Select
                          value={m.material_id || ''}
                          onChange={e => {
                            const mid = e.target.value;
                            if (!mid) { updateMaterial(idx, 'material_id', ''); updateMaterial(idx, 'search', ''); updateMaterial(idx, 'unit_of_measurement', ''); updateMaterial(idx, 'rate', ''); updateMaterial(idx, 'line_total', 0); return; }
                            const mat = rateListMaterials.find(mt => String(mt.id) === mid);
                            selectMaterial(idx, mat);
                          }}
                          className="min-w-[180px]"
                        >
                          <option value="">Select from rate list...</option>
                          {rateListMaterials.map(mat => (
                            <option key={mat.id} value={mat.id}>{mat.material_code} — {mat.material_name}</option>
                          ))}
                        </Select>
                      </td>
                      <td className="px-4 py-2 text-xs">{m.unit_of_measurement || '-'}</td>
                      <td className="px-4 py-2"><Input type="number" value={m.received_quantity} onChange={e => updateMaterial(idx, 'received_quantity', e.target.value)} min="0" step="0.001" /></td>
                      <td className="px-4 py-2"><Input type="number" value={m.rate} onChange={e => updateMaterial(idx, 'rate', e.target.value)} min="0" step="0.01" /></td>
                      <td className="px-4 py-2 text-sm font-semibold text-green-700">{formatCurrency(m.line_total)}</td>
                      <td className="px-4 py-2"><button type="button" onClick={() => setMaterials(materials.filter((_, i) => i !== idx))} className="text-red-400 hover:text-red-600 text-lg">&times;</button></td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-green-50 border-t-2 border-green-200">
                    <td colSpan={5} className="px-4 py-2.5 text-sm font-bold text-right">Total Amount:</td>
                    <td className="px-4 py-2.5 text-base font-bold text-green-700">{formatCurrency(total)}</td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button type="submit" loading={saving}>Create SRN & Update Inventory</Button>
          <Button type="button" variant="secondary" onClick={() => navigate('/srn')}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}
