import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { FormField, Input, Select } from '../../components/ui/FormField';
import PageHeader from '../../components/PageHeader';
import { formatCurrency, formatDate, formatDateInput } from '../../utils/helpers';

const CATEGORIES = ['Conductor', 'Transformer', 'Pole', 'Cable', 'Hardware', 'Meter', 'Other'];
const UNITS = ['Nos', 'Meter', 'KG', 'Set', 'Roll', 'Lot'];
const EMPTY = { material_code: '', material_name: '', material_category: '', unit_of_measurement: '', issue_rate: '', effective_date: formatDateInput(new Date()) };

export default function StoreRateMaster() {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [rateModalOpen, setRateModalOpen] = useState(false);
  const [editMat, setEditMat] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [rateForm, setRateForm] = useState({ material_id: '', current_rate: '', effective_from: formatDateInput(new Date()), remarks: '' });
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const toast = useToast();

  const fetchMaterials = async () => {
    try {
      const res = await api.get('/store-rates', { params: { search } });
      setMaterials(res.data.data);
    } catch (err) {
      toast.error('Failed to load materials');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchMaterials(); }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editMat) {
        await api.put(`/store-rates/${editMat.id}`, form);
        toast.success('Material updated');
      } else {
        await api.post('/store-rates', form);
        toast.success('Material created');
      }
      setModalOpen(false);
      fetchMaterials();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleRateSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/store-rates/current-rates', rateForm);
      toast.success('Rate updated successfully');
      setRateModalOpen(false);
      fetchMaterials();
    } catch (err) {
      toast.error('Failed to update rate');
    } finally {
      setSaving(false);
    }
  };

  const filtered = materials.filter(m =>
    `${m.material_name} ${m.material_code}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <PageHeader title="Store Rate List" subtitle="Manage materials and current rates"
        actions={<Button onClick={() => { setForm(EMPTY); setEditMat(null); setModalOpen(true); }}>+ Add Material</Button>} />

      <Card>
        <div className="p-4 border-b border-gray-100 flex items-center gap-3">
          <Input placeholder="Search material..." value={search} onChange={e => { setSearch(e.target.value); }} className="max-w-xs"
            onKeyDown={e => e.key === 'Enter' && fetchMaterials()} />
          <Button variant="secondary" size="sm" onClick={fetchMaterials}>Search</Button>
        </div>

        {loading ? (
          <div className="p-8 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-800 mx-auto"></div></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-blue-800 text-white">
                  {['Code', 'Material Name', 'Category', 'Unit', 'Issue Rate', 'Current Rate', 'Stock', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(m => {
                  const currentRate = m.current_rates?.[0]?.current_rate;
                  const stock = m.inventory;
                  const currentStock = stock ? Number(stock.opening_stock) + Number(stock.received_quantity) - Number(stock.issued_quantity) : 0;
                  return (
                    <tr key={m.id} className="border-b border-gray-100 hover:bg-blue-50">
                      <td className="px-4 py-2.5 text-xs font-mono font-bold text-blue-700">{m.material_code}</td>
                      <td className="px-4 py-2.5 text-sm">{m.material_name}</td>
                      <td className="px-4 py-2.5 text-xs">
                        <span className="bg-purple-100 text-purple-700 px-2 py-0.5 rounded">{m.material_category}</span>
                      </td>
                      <td className="px-4 py-2.5 text-xs">{m.unit_of_measurement}</td>
                      <td className="px-4 py-2.5 text-xs">{formatCurrency(m.issue_rate)}</td>
                      <td className="px-4 py-2.5 text-xs font-semibold text-green-700">{currentRate ? formatCurrency(currentRate) : '-'}</td>
                      <td className="px-4 py-2.5 text-xs">
                        <span className={`font-semibold ${currentStock < 10 ? 'text-red-600' : 'text-gray-700'}`}>
                          {currentStock} {m.unit_of_measurement}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex gap-1">
                          <Button variant="outline" size="sm" onClick={() => { setForm({ ...m, effective_date: formatDateInput(m.effective_date) }); setEditMat(m); setModalOpen(true); }}>Edit</Button>
                          <Button variant="success" size="sm" onClick={() => { setRateForm({ material_id: m.id, current_rate: currentRate || m.issue_rate, effective_from: formatDateInput(new Date()), remarks: '' }); setRateModalOpen(true); }}>Rate</Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Material Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editMat ? 'Edit Material' : 'Add Material'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Material Code" required>
              <Input value={form.material_code} onChange={e => setForm({ ...form, material_code: e.target.value })} required disabled={!!editMat} />
            </FormField>
            <FormField label="Category" required>
              <Select value={form.material_category} onChange={e => setForm({ ...form, material_category: e.target.value })} required>
                <option value="">Select...</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </Select>
            </FormField>
          </div>
          <FormField label="Material Name" required>
            <Input value={form.material_name} onChange={e => setForm({ ...form, material_name: e.target.value })} required />
          </FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Unit of Measurement" required>
              <Select value={form.unit_of_measurement} onChange={e => setForm({ ...form, unit_of_measurement: e.target.value })} required>
                <option value="">Select...</option>
                {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
              </Select>
            </FormField>
            <FormField label="Issue Rate (₹)" required>
              <Input type="number" value={form.issue_rate} onChange={e => setForm({ ...form, issue_rate: e.target.value })} required min="0" step="0.01" />
            </FormField>
          </div>
          <FormField label="Effective Date" required>
            <Input type="date" value={form.effective_date} onChange={e => setForm({ ...form, effective_date: e.target.value })} required />
          </FormField>
          <div className="flex gap-3 justify-end">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editMat ? 'Update' : 'Create'}</Button>
          </div>
        </form>
      </Modal>

      {/* Rate Update Modal */}
      <Modal open={rateModalOpen} onClose={() => setRateModalOpen(false)} title="Update Current Store Rate">
        <form onSubmit={handleRateSave} className="space-y-4">
          <FormField label="New Rate (₹)" required>
            <Input type="number" value={rateForm.current_rate} onChange={e => setRateForm({ ...rateForm, current_rate: e.target.value })} required min="0" step="0.01" />
          </FormField>
          <FormField label="Effective From" required>
            <Input type="date" value={rateForm.effective_from} onChange={e => setRateForm({ ...rateForm, effective_from: e.target.value })} required />
          </FormField>
          <FormField label="Remarks">
            <Input value={rateForm.remarks} onChange={e => setRateForm({ ...rateForm, remarks: e.target.value })} />
          </FormField>
          <div className="flex gap-3 justify-end">
            <Button variant="secondary" type="button" onClick={() => setRateModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Update Rate</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
