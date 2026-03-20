import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { FormField, Input, Textarea } from '../../components/ui/FormField';
import PageHeader from '../../components/PageHeader';
import { formatCurrency, getCurrentFinancialYear } from '../../utils/helpers';

const EMPTY = { budget_head_code: '', budget_head_name: '', financial_year: getCurrentFinancialYear(), sanctioned_amount: '', provisional_debit: 0, final_debit: 0 };

export default function BudgetHeadMaster() {
  const [heads, setHeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editHead, setEditHead] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const fetchHeads = async () => {
    try {
      const res = await api.get('/budget-heads');
      setHeads(res.data.data);
    } catch (err) {
      toast.error('Failed to load budget heads');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchHeads(); }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editHead) {
        await api.put(`/budget-heads/${editHead.id}`, form);
        toast.success('Budget head updated');
      } else {
        await api.post('/budget-heads', form);
        toast.success('Budget head created');
      }
      setModalOpen(false);
      fetchHeads();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader title="Budget Head Master" subtitle="Manage budget heads and allocations"
        actions={<Button onClick={() => { setForm(EMPTY); setEditHead(null); setModalOpen(true); }}>+ Add Budget Head</Button>} />

      <Card>
        {loading ? (
          <div className="p-8 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-800 mx-auto"></div></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-blue-800 text-white">
                  {['Code', 'Name', 'FY', 'Sanctioned', 'Provisional Debit', 'Final Debit', 'Available', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {heads.map(h => {
                  const available = Number(h.sanctioned_amount) - Number(h.provisional_debit);
                  return (
                    <tr key={h.id} className="border-b border-gray-100 hover:bg-blue-50">
                      <td className="px-4 py-2.5 text-xs font-mono font-bold text-blue-700">{h.budget_head_code}</td>
                      <td className="px-4 py-2.5 text-sm">{h.budget_head_name}</td>
                      <td className="px-4 py-2.5 text-xs bg-blue-50 text-blue-700 rounded">{h.financial_year}</td>
                      <td className="px-4 py-2.5 text-xs font-semibold">{formatCurrency(h.sanctioned_amount)}</td>
                      <td className="px-4 py-2.5 text-xs text-amber-700">{formatCurrency(h.provisional_debit)}</td>
                      <td className="px-4 py-2.5 text-xs text-red-700">{formatCurrency(h.final_debit)}</td>
                      <td className="px-4 py-2.5 text-xs font-bold text-green-700">{formatCurrency(available)}</td>
                      <td className="px-4 py-2.5">
                        <Button variant="outline" size="sm" onClick={() => { setForm({ ...h }); setEditHead(h); setModalOpen(true); }}>Edit</Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editHead ? 'Edit Budget Head' : 'Add Budget Head'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Budget Head Code" required>
              <Input value={form.budget_head_code} onChange={e => setForm({ ...form, budget_head_code: e.target.value })} required disabled={!!editHead} />
            </FormField>
            <FormField label="Financial Year" required>
              <Input value={form.financial_year} onChange={e => setForm({ ...form, financial_year: e.target.value })} required placeholder="2025-26" />
            </FormField>
          </div>
          <FormField label="Budget Head Name" required>
            <Input value={form.budget_head_name} onChange={e => setForm({ ...form, budget_head_name: e.target.value })} required />
          </FormField>
          <FormField label="Sanctioned Amount (₹)" required>
            <Input type="number" value={form.sanctioned_amount} onChange={e => setForm({ ...form, sanctioned_amount: e.target.value })} required min="0" step="0.01" />
          </FormField>
          <div className="flex gap-3 justify-end">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editHead ? 'Update' : 'Create'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
