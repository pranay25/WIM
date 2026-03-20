import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { FormField, Input, Select, Textarea } from '../../components/ui/FormField';
import PageHeader from '../../components/PageHeader';
import { formatCurrency, formatDateInput } from '../../utils/helpers';

export default function WIMForm() {
  const navigate = useNavigate();
  const toast = useToast();
  const [sanctionedEstimates, setSanctionedEstimates] = useState([]);
  const [selectedEst, setSelectedEst] = useState(null);
  const [form, setForm] = useState({ estimate_id: '', sub_division_code: '', date_of_sanction: formatDateInput(new Date()), remarks: '' });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        // Load all sanctioned estimates and all WIMs
        const [estimatesRes, wimsRes] = await Promise.all([
          api.get('/estimates', { params: { status: 'Sanctioned' } }),
          api.get('/wim'),
        ]);
        
        // Build a Set of estimate_ids that already have WIMs
        const estimatesWithWim = new Set(wimsRes.data.data.map(w => w.estimate_id));
        
        // Filter out estimates that already have a WIM
        const availableEstimates = estimatesRes.data.data.filter(est => !estimatesWithWim.has(est.id));
        
        setSanctionedEstimates(availableEstimates);
      } catch (err) {
        toast.error('Failed to load estimates');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const handleEstimateChange = (id) => {
    const est = sanctionedEstimates.find(e => e.id === parseInt(id));
    setSelectedEst(est);
    setForm(f => ({ ...f, estimate_id: id, sub_division_code: est?.sub_division || '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post('/wim', { ...form, estimate_id: parseInt(form.estimate_id) });
      toast.success(`WIM ${res.data.data.full_wim_number} generated successfully!`);
      navigate('/wim');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate WIM');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <PageHeader title="Generate WIM Number" subtitle="Create Work Identification Memory after sanction" />

      <div className="mb-4 bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800">
        WIM can only be generated for <strong>Sanctioned estimates</strong>. This will create a provisional budget debit and notify all stakeholders.
      </div>

      <Card>
        <CardHeader><CardTitle>WIM Details</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label="Select Sanctioned Estimate" required>
              <Select value={form.estimate_id} onChange={e => handleEstimateChange(e.target.value)} required disabled={loading}>
                <option value="">{loading ? 'Loading...' : 'Select estimate...'}</option>
                {sanctionedEstimates.map(est => (
                  <option key={est.id} value={est.id}>{est.estimate_number} — {est.work_name}</option>
                ))}
              </Select>
            </FormField>

            {!loading && sanctionedEstimates.length === 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-800">
                ⚠ No sanctioned estimates available for WIM generation. Either no estimates have been sanctioned yet, or all sanctioned estimates already have WIMs.
              </div>
            )}

            {selectedEst && (
              <div className="bg-gray-50 rounded-lg p-4 text-sm space-y-2 border border-gray-200">
                <div className="flex justify-between"><span className="text-gray-500">Work Name:</span><span className="font-semibold">{selectedEst.work_name}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Budget Head:</span><span>{selectedEst.budget_head?.budget_head_code} - {selectedEst.budget_head?.budget_head_name}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Grand Total:</span><span className="font-bold text-blue-800">{formatCurrency(selectedEst.grand_total)}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Available Budget:</span>
                  <span className={`font-bold ${Number(selectedEst.budget_head?.sanctioned_amount) - Number(selectedEst.budget_head?.provisional_debit) >= Number(selectedEst.grand_total) ? 'text-green-600' : 'text-red-600'}`}>
                    {formatCurrency(Number(selectedEst.budget_head?.sanctioned_amount) - Number(selectedEst.budget_head?.provisional_debit))}
                  </span>
                </div>
              </div>
            )}

            <FormField label="Sub Division Code" required>
              <Input value={form.sub_division_code} onChange={e => setForm({ ...form, sub_division_code: e.target.value })} required placeholder="e.g. SUB01" />
            </FormField>

            <FormField label="Date of Sanction" required>
              <Input type="date" value={form.date_of_sanction} onChange={e => setForm({ ...form, date_of_sanction: e.target.value })} required />
            </FormField>

            <FormField label="Remarks">
              <Textarea value={form.remarks} onChange={e => setForm({ ...form, remarks: e.target.value })} />
            </FormField>

            <div className="flex gap-3">
              <Button type="submit" loading={saving}>Generate WIM Number</Button>
              <Button type="button" variant="secondary" onClick={() => navigate('/wim')}>Cancel</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
