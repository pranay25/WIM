import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { FormField, Input, Select, Textarea } from '../../components/ui/FormField';
import PageHeader from '../../components/PageHeader';
import { formatCurrency } from '../../utils/helpers';

export default function IndentForm() {
  const navigate = useNavigate();
  const toast = useToast();
  const [wims, setWims] = useState([]);
  const [selectedWim, setSelectedWim] = useState(null);
  const [form, setForm] = useState({ wim_id: '', sub_division: '', purpose: '', remarks: '', deposit_receipt_no: '', deposit_receipt_date: '' });
  const [depositReceiptFile, setDepositReceiptFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const isDepositWork = selectedWim?.estimate?.work_type === 'Deposit_Work';

  useEffect(() => {
    // Load Active and Partial WIMs (Partial means some materials still remain)
    api.get('/wim', { params: { status: 'Active,Partial' } }).then(r => setWims(r.data.data || [])).catch(() => setWims([]));
  }, []);

  const handleWimChange = (id) => {
    const wim = wims.find(w => w.id === parseInt(id));
    setSelectedWim(wim);
    setForm(f => ({ ...f, wim_id: id, sub_division: wim?.sub_division_code || '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isDepositWork && (!form.deposit_receipt_no || !form.deposit_receipt_date)) {
      toast.error('Deposit Work: Receipt No and Receipt Date are required');
      return;
    }
    if (isDepositWork && !depositReceiptFile) {
      toast.error('Deposit Work: Please attach the deposit receipt (PDF or image)');
      return;
    }
    setSaving(true);
    try {
      let res;
      if (isDepositWork && depositReceiptFile) {
        const formData = new FormData();
        formData.append('wim_id', form.wim_id);
        formData.append('sub_division', form.sub_division);
        formData.append('purpose', form.purpose);
        formData.append('remarks', form.remarks || '');
        formData.append('deposit_receipt_no', form.deposit_receipt_no);
        formData.append('deposit_receipt_date', form.deposit_receipt_date);
        formData.append('deposit_receipt_file', depositReceiptFile);
        res = await api.post('/indents', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      } else {
        res = await api.post('/indents', { ...form, wim_id: parseInt(form.wim_id) });
      }
      toast.success(`Indent ${res.data.data.indent_number} created as Draft. Submit it from the list for AE review.`);
      navigate('/indents');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create indent');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <PageHeader title="New Material Indent" subtitle="Request materials against WIM" />

      <div className="mb-4 bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm text-yellow-800">
        <strong>Note:</strong> A valid WIM number must exist before raising a material indent. After creating the indent, submit it to AE for review before it goes to ACOS.
      </div>

      <Card>
        <CardHeader><CardTitle>Indent Details</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label="Select WIM Number" required>
              <Select value={form.wim_id} onChange={e => handleWimChange(e.target.value)} required>
                <option value="">Select WIM (Active / Partial)...</option>
                {wims.map(w => (
                  <option key={w.id} value={w.id}>
                    {w.full_wim_number} — {w.work_name} [{w.wim_status}]
                  </option>
                ))}
              </Select>
            </FormField>

            {wims.length === 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-800">
                No Active or Partial WIMs available. All materials may have been issued (Closed), or no WIM has been generated yet.
              </div>
            )}

            {selectedWim && (
              <div className={`rounded-lg p-3 text-sm border ${selectedWim.wim_status === 'Partial' ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-green-50 border-green-200 text-green-800'}`}>
                <p className="font-semibold">
                  {selectedWim.wim_status === 'Partial' ? '⚡ Partial WIM — Some materials already issued' : '✓ Active WIM'}
                  {isDepositWork && <span className="ml-2 text-amber-700">(Deposit Work — attach receipt)</span>}
                </p>
                <p className="mt-1">Sanctioned Amount: <strong>{formatCurrency(selectedWim.sanctioned_amount)}</strong> | Status: <strong>{selectedWim.wim_status}</strong></p>
              </div>
            )}

            {isDepositWork && (
              <>
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800">
                  <strong>Deposit Work:</strong> Before submitting indent, attach the deposit receipt and enter receipt details.
                </div>
                <FormField label="Deposit Receipt No" required>
                  <Input value={form.deposit_receipt_no} onChange={e => setForm({ ...form, deposit_receipt_no: e.target.value })} placeholder="Receipt number" required={isDepositWork} />
                </FormField>
                <FormField label="Deposit Receipt Date" required>
                  <Input type="date" value={form.deposit_receipt_date} onChange={e => setForm({ ...form, deposit_receipt_date: e.target.value })} required={isDepositWork} />
                </FormField>
                <FormField label="Deposit Receipt Attachment (PDF / Image)" required>
                  <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={e => setDepositReceiptFile(e.target.files[0])} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-blue-50 file:text-blue-700" />
                  {depositReceiptFile && <p className="text-xs text-green-600 mt-1">Selected: {depositReceiptFile.name}</p>}
                </FormField>
              </>
            )}

            <FormField label="Sub Division" required>
              <Input value={form.sub_division} onChange={e => setForm({ ...form, sub_division: e.target.value })} required />
            </FormField>
            <FormField label="Purpose" required>
              <Textarea value={form.purpose} onChange={e => setForm({ ...form, purpose: e.target.value })} placeholder="Describe the purpose of material requirement..." required />
            </FormField>
            <FormField label="Remarks">
              <Textarea value={form.remarks} onChange={e => setForm({ ...form, remarks: e.target.value })} />
            </FormField>

            <div className="flex gap-3">
              <Button type="submit" loading={saving}>Create Indent</Button>
              <Button type="button" variant="secondary" onClick={() => navigate('/indents')}>Cancel</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
