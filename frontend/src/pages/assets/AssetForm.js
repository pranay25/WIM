import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { FormField, Input, Select, Textarea } from '../../components/ui/FormField';
import PageHeader from '../../components/PageHeader';
import { formatDateInput } from '../../utils/helpers';

export default function AssetForm() {
  const navigate = useNavigate();
  const toast = useToast();
  const [atds, setAtds] = useState([]);
  const [budgetHeads, setBudgetHeads] = useState([]);
  const [form, setForm] = useState({ atd_id: '', asset_name: '', asset_value: '', date_of_capitalization: formatDateInput(new Date()), budget_head_id: '', remarks: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/atd').then(r => setAtds(r.data.data));
    api.get('/budget-heads').then(r => setBudgetHeads(r.data.data));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post('/assets', { ...form, atd_id: parseInt(form.atd_id), budget_head_id: parseInt(form.budget_head_id) });
      toast.success(`Asset ${res.data.data.asset_number} created`);
      navigate('/assets');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl">
      <PageHeader title="New Asset" subtitle="Register capitalized asset" />
      <Card>
        <CardHeader><CardTitle>Asset Details</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label="Against ATD" required>
              <Select value={form.atd_id} onChange={e => setForm({ ...form, atd_id: e.target.value })} required>
                <option value="">Select ATD...</option>
                {atds.map(a => <option key={a.id} value={a.id}>{a.atd_number} — {a.supplier_name}</option>)}
              </Select>
            </FormField>
            <FormField label="Asset Name" required>
              <Input value={form.asset_name} onChange={e => setForm({ ...form, asset_name: e.target.value })} required />
            </FormField>
            <FormField label="Asset Value (₹)" required>
              <Input type="number" value={form.asset_value} onChange={e => setForm({ ...form, asset_value: e.target.value })} required min="0" step="0.01" />
            </FormField>
            <FormField label="Date of Capitalization" required>
              <Input type="date" value={form.date_of_capitalization} onChange={e => setForm({ ...form, date_of_capitalization: e.target.value })} required />
            </FormField>
            <FormField label="Budget Head" required>
              <Select value={form.budget_head_id} onChange={e => setForm({ ...form, budget_head_id: e.target.value })} required>
                <option value="">Select...</option>
                {budgetHeads.map(h => <option key={h.id} value={h.id}>{h.budget_head_code} - {h.budget_head_name}</option>)}
              </Select>
            </FormField>
            <FormField label="Remarks">
              <Textarea value={form.remarks} onChange={e => setForm({ ...form, remarks: e.target.value })} />
            </FormField>
            <div className="flex gap-3">
              <Button type="submit" loading={saving}>Create Asset</Button>
              <Button type="button" variant="secondary" onClick={() => navigate('/assets')}>Cancel</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
