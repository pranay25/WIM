import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { FormField, Input, Select, Textarea } from '../../components/ui/FormField';
import PageHeader from '../../components/PageHeader';
import { formatCurrency, getCurrentFinancialYear } from '../../utils/helpers';

const EMPTY = { designation: '', minimum_amount: '', maximum_amount: '', financial_year: getCurrentFinancialYear(), remarks: '' };

export default function DOPMaster() {
  const [dops, setDops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editDop, setEditDop] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const fetchDops = async () => {
    try {
      const res = await api.get('/dop');
      setDops(res.data.data);
    } catch (err) {
      toast.error('Failed to load DOP');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchDops(); }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editDop) {
        await api.put(`/dop/${editDop.id}`, form);
        toast.success('DOP updated');
      } else {
        await api.post('/dop', form);
        toast.success('DOP created');
      }
      setModalOpen(false);
      fetchDops();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this DOP entry?')) return;
    try {
      await api.delete(`/dop/${id}`);
      toast.success('Deleted');
      fetchDops();
    } catch (err) {
      toast.error('Failed to delete');
    }
  };

  return (
    <div>
      <PageHeader title="Delegation of Power" subtitle="Define sanctioning authority limits"
        actions={<Button onClick={() => { setForm(EMPTY); setEditDop(null); setModalOpen(true); }}>+ Add DOP Entry</Button>} />

      <div className="mb-4 bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800">
        <strong>How it works:</strong> When an estimate is submitted, the system automatically routes it to the sanctioning authority based on the estimated amount and this DOP configuration.
      </div>

      <Card>
        {loading ? (
          <div className="p-8 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-800 mx-auto"></div></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-blue-800 text-white">
                  {['Designation', 'Min Amount', 'Max Amount', 'Financial Year', 'Remarks', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dops.map(d => (
                  <tr key={d.id} className="border-b border-gray-100 hover:bg-blue-50">
                    <td className="px-4 py-2.5">
                      <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded font-bold">{d.designation}</span>
                    </td>
                    <td className="px-4 py-2.5 text-sm font-semibold">{formatCurrency(d.minimum_amount)}</td>
                    <td className="px-4 py-2.5 text-sm font-semibold">{formatCurrency(d.maximum_amount)}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-600">{d.financial_year}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-600">{d.remarks}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex gap-1">
                        <Button variant="outline" size="sm" onClick={() => { setForm({ ...d }); setEditDop(d); setModalOpen(true); }}>Edit</Button>
                        <Button variant="danger" size="sm" onClick={() => handleDelete(d.id)}>Delete</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editDop ? 'Edit DOP Entry' : 'Add DOP Entry'}>
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Designation" required>
            <Select value={form.designation} onChange={e => setForm({ ...form, designation: e.target.value })} required>
              <option value="">Select...</option>
              {['AE', 'EE', 'SE'].map(d => <option key={d} value={d}>{d}</option>)}
            </Select>
          </FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Minimum Amount (₹)" required>
              <Input type="number" value={form.minimum_amount} onChange={e => setForm({ ...form, minimum_amount: e.target.value })} required min="0" />
            </FormField>
            <FormField label="Maximum Amount (₹)" required>
              <Input type="number" value={form.maximum_amount} onChange={e => setForm({ ...form, maximum_amount: e.target.value })} required min="0" />
            </FormField>
          </div>
          <FormField label="Financial Year" required>
            <Input value={form.financial_year} onChange={e => setForm({ ...form, financial_year: e.target.value })} required />
          </FormField>
          <FormField label="Remarks">
            <Textarea value={form.remarks} onChange={e => setForm({ ...form, remarks: e.target.value })} />
          </FormField>
          <div className="flex gap-3 justify-end">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editDop ? 'Update' : 'Create'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
