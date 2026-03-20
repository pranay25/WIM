import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { FormField, Input, Select, Textarea } from '../../components/ui/FormField';
import PageHeader from '../../components/PageHeader';
import { formatDateInput } from '../../utils/helpers';

export default function ATDForm() {
  const navigate = useNavigate();
  const toast = useToast();
  const [srns, setSrns] = useState([]);
  const [form, setForm] = useState({ srn_id: '', supplier_name: '', atd_date: formatDateInput(new Date()), atd_amount: '', head_office_ao_reference: '', remarks: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { api.get('/srn').then(r => setSrns(r.data.data)); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post('/atd', { ...form, srn_id: parseInt(form.srn_id) });
      toast.success(`ATD ${res.data.data.atd_number} created`);
      navigate('/atd');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl">
      <PageHeader title="New ATD Entry" subtitle="Accounted Transfer Document from Head Office" />
      <Card>
        <CardHeader><CardTitle>ATD Details</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label="Against SRN" required>
              <Select value={form.srn_id} onChange={e => { const srn = srns.find(s => s.id === parseInt(e.target.value)); setForm({ ...form, srn_id: e.target.value, supplier_name: srn?.supplier_name || '' }); }} required>
                <option value="">Select SRN...</option>
                {srns.map(s => <option key={s.id} value={s.id}>{s.srn_number} — {s.supplier_name}</option>)}
              </Select>
            </FormField>
            <FormField label="Supplier Name" required>
              <Input value={form.supplier_name} onChange={e => setForm({ ...form, supplier_name: e.target.value })} required />
            </FormField>
            <FormField label="ATD Date" required>
              <Input type="date" value={form.atd_date} onChange={e => setForm({ ...form, atd_date: e.target.value })} required />
            </FormField>
            <FormField label="ATD Amount (₹)" required>
              <Input type="number" value={form.atd_amount} onChange={e => setForm({ ...form, atd_amount: e.target.value })} required min="0" step="0.01" />
            </FormField>
            <FormField label="HO AO Reference">
              <Input value={form.head_office_ao_reference} onChange={e => setForm({ ...form, head_office_ao_reference: e.target.value })} />
            </FormField>
            <FormField label="Remarks">
              <Textarea value={form.remarks} onChange={e => setForm({ ...form, remarks: e.target.value })} />
            </FormField>
            <div className="flex gap-3">
              <Button type="submit" loading={saving}>Create ATD</Button>
              <Button type="button" variant="secondary" onClick={() => navigate('/atd')}>Cancel</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
