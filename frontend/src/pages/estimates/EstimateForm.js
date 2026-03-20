import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { FormField, Input, Select, Textarea } from '../../components/ui/FormField';
import PageHeader from '../../components/PageHeader';
import { formatCurrency, formatDateInput } from '../../utils/helpers';

const WORK_TYPES = ['New_Connection', 'Maintenance', 'Upgradation', 'Fault_Restoration', 'Capital_Work', 'Deposit_Work'];
const UNITS = ['Nos', 'Meter', 'KG', 'Set', 'Roll', 'Lot'];
const EMPTY_MATERIAL = () => ({ _id: Date.now() + Math.random(), material_id: '', material_name: '', unit_of_measurement: '', quantity: '', issue_rate: '', line_total: 0, searchQuery: '' });
const EMPTY_DISMANTLED = () => ({ _id: Date.now() + Math.random(), material_id: '', material_name: '', unit_of_measurement: '', quantity: '', rate: '', line_total: 0, material_type: 'Transformer', searchQuery: '' });

function MaterialSearch({ value, onChange, onSelect, placeholder }) {
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);

  const search = useCallback(async (q) => {
    if (!q || q.length < 2) { setResults([]); return; }
    try {
      const res = await api.get('/store-rates', { params: { search: q } });
      setResults(res.data.data.slice(0, 10));
      setOpen(true);
    } catch {}
  }, []);

  useEffect(() => {
    const t = setTimeout(() => search(value), 300);
    return () => clearTimeout(t);
  }, [value, search]);

  return (
    <div className="relative">
      <Input
        value={value}
        onChange={e => { onChange(e.target.value); }}
        placeholder={placeholder || "Type to search material..."}
        onFocus={() => value && setOpen(true)}
      />
      {open && results.length > 0 && (
        <div className="absolute z-50 top-full left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto mt-1">
          {results.map(m => {
            const currentRate = m.current_rates?.[0]?.current_rate || m.issue_rate;
            const stock = m.inventory ? Number(m.inventory.opening_stock) + Number(m.inventory.received_quantity) - Number(m.inventory.issued_quantity) : 'N/A';
            return (
              <button key={m.id} type="button" onMouseDown={() => { onSelect(m, currentRate); setOpen(false); }}
                className="w-full text-left px-3 py-2 hover:bg-blue-50 border-b border-gray-100 last:border-0">
                <p className="text-sm font-medium text-gray-900">{m.material_name}</p>
                <p className="text-xs text-gray-500">{m.material_code} | {m.unit_of_measurement} | Rate: {formatCurrency(currentRate)} | Stock: {stock}</p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function EstimateForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [budgetHeads, setBudgetHeads] = useState([]);
  const [rateListMaterials, setRateListMaterials] = useState([]);
  const [materials, setMaterials] = useState([EMPTY_MATERIAL()]);
  const [dismantled, setDismantled] = useState([]);
  const [saving, setSaving] = useState(false);
  const [sldFile, setSldFile] = useState(null);
  const [form, setForm] = useState({
    work_name: '', work_location: '', work_description: '', budget_head_id: '',
    work_type: '', sub_division: '', date_of_preparation: formatDateInput(new Date()),
    sld_enclosed: false, notes: '',
  });

  useEffect(() => {
    api.get('/budget-heads').then(r => setBudgetHeads(r.data.data));
    api.get('/store-rates').then(r => setRateListMaterials(r.data.data || [])).catch(() => setRateListMaterials([]));
    if (id) {
      api.get(`/estimates/${id}`).then(r => {
        const est = r.data.data;
        setMaterials(est.materials.map(m => ({
          _id: m.id, material_id: m.material_id, material_name: m.material?.material_name || '',
          unit_of_measurement: m.unit_of_measurement, quantity: m.quantity, issue_rate: m.issue_rate,
          line_total: Number(m.line_total), searchQuery: m.material?.material_name || '',
        })));
        setDismantled(est.dismantled_materials.map(m => ({
          _id: m.id, material_id: m.material_id, material_name: m.material?.material_name || '',
          unit_of_measurement: m.unit_of_measurement, quantity: m.quantity, rate: m.rate,
          line_total: Number(m.line_total), material_type: m.material_type, searchQuery: m.material?.material_name || '',
        })));
        api.get('/budget-heads').then(bhRes => {
          const heads = bhRes.data.data || [];
          const dw = heads.find(h => h.budget_head_code === 'DW');
          const budgetId = est.work_type === 'Deposit_Work' && dw ? dw.id : est.budget_head_id;
          setForm({
            work_name: est.work_name, work_location: est.work_location,
            work_description: est.work_description || '', budget_head_id: budgetId,
            work_type: est.work_type, sub_division: est.sub_division,
            date_of_preparation: formatDateInput(est.date_of_preparation),
            sld_enclosed: est.sld_enclosed, notes: est.notes || '',
          });
        }).catch(() => setForm({
          work_name: est.work_name, work_location: est.work_location,
          work_description: est.work_description || '', budget_head_id: est.budget_head_id,
          work_type: est.work_type, sub_division: est.sub_division,
          date_of_preparation: formatDateInput(est.date_of_preparation),
          sld_enclosed: est.sld_enclosed, notes: est.notes || '',
        }));
      });
    }
  }, [id]);

  const updateMaterial = (idx, field, value) => {
    const updated = [...materials];
    updated[idx] = { ...updated[idx], [field]: value };
    if (field === 'quantity' || field === 'issue_rate') {
      const q = field === 'quantity' ? Number(value) : Number(updated[idx].quantity);
      const r = field === 'issue_rate' ? Number(value) : Number(updated[idx].issue_rate);
      updated[idx].line_total = q * r;
    }
    setMaterials(updated);
  };

  const updateDismantled = (idx, field, value) => {
    const updated = [...dismantled];
    updated[idx] = { ...updated[idx], [field]: value };
    if (field === 'quantity' || field === 'rate') {
      const q = field === 'quantity' ? Number(value) : Number(updated[idx].quantity);
      const r = field === 'rate' ? Number(value) : Number(updated[idx].rate);
      updated[idx].line_total = q * r;
    }
    setDismantled(updated);
  };

  const grandTotal = materials.reduce((s, m) => s + Number(m.line_total || 0), 0);
  const dismantledTotal = dismantled.reduce((s, m) => s + Number(m.line_total || 0), 0);

  // JPR5-969 calculations
  const A = grandTotal, B = A * 0.10, C = A * 0.10, I = dismantledTotal * 0.10;
  const D = A + B + C + I, F = D * 0.20, G = D + F;
  const tCost = dismantled.filter(m => m.material_type === 'Transformer').reduce((s, m) => s + Number(m.line_total || 0), 0);
  const lCost = dismantled.filter(m => m.material_type !== 'Transformer').reduce((s, m) => s + Number(m.line_total || 0), 0);
  const netCost = G - (tCost * 0.5 + lCost * 0.25);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validMaterials = materials.filter(m => m.material_id && Number(m.quantity) > 0);
    if (validMaterials.length === 0) { toast.error('Add at least one material: select from the list and enter quantity.'); return; }
    const hasInvalid = validMaterials.some(m => !m.quantity || !m.issue_rate || Number(m.quantity) <= 0);
    if (hasInvalid) { toast.error('All materials must have valid quantity and rate'); return; }
    if (!form.budget_head_id || form.budget_head_id === '' || isNaN(parseInt(form.budget_head_id))) {
      toast.error('Please select a valid budget head');
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      
      Object.keys(form).forEach(key => {
        if (form[key] !== null && form[key] !== undefined && form[key] !== '') {
          formData.append(key, form[key]);
        }
      });

      formData.append('materials', JSON.stringify(validMaterials.map(m => ({
        material_id: m.material_id, quantity: Number(m.quantity),
        unit_of_measurement: m.unit_of_measurement, issue_rate: Number(m.issue_rate),
      }))));

      formData.append('dismantled_materials', JSON.stringify(dismantled.filter(m => m.material_id).map(m => ({
        material_id: m.material_id, quantity: Number(m.quantity),
        unit_of_measurement: m.unit_of_measurement, rate: Number(m.rate),
        material_type: m.material_type,
      }))));

      if (sldFile) {
        formData.append('sld_file', sldFile);
      }

      if (id) {
        await api.put(`/estimates/${id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        toast.success('Estimate updated successfully');
      } else {
        const res = await api.post('/estimates', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        toast.success(`Estimate ${res.data.data.estimate_number} created successfully`);
      }
      navigate('/estimates');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save estimate');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-6xl space-y-6">
      <PageHeader title={id ? 'Edit Estimate' : 'New Work Estimate'} subtitle="Fill all required details" />

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Work Details */}
        <Card>
          <CardHeader><CardTitle>Work Details</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="Work Name" required className="md:col-span-2">
                <Input value={form.work_name} onChange={e => setForm({ ...form, work_name: e.target.value })} required placeholder="Enter work name" />
              </FormField>
              <FormField label="Work Location" required>
                <Input value={form.work_location} onChange={e => setForm({ ...form, work_location: e.target.value })} required />
              </FormField>
              <FormField label="Sub Division" required>
                <Input value={form.sub_division} onChange={e => setForm({ ...form, sub_division: e.target.value })} required placeholder="e.g. SUB01" />
              </FormField>
              <FormField label="Work Type" required>
                <Select
                  value={form.work_type}
                  onChange={e => {
                    const wt = e.target.value;
                    const dwHead = budgetHeads.find(h => h.budget_head_code === 'DW');
                    setForm({
                      ...form,
                      work_type: wt,
                      budget_head_id: wt === 'Deposit_Work' && dwHead ? String(dwHead.id) : form.budget_head_id,
                    });
                  }}
                  required
                >
                  <option value="">Select...</option>
                  {WORK_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                </Select>
              </FormField>
              <FormField label="Budget Head" required>
                <Select
                  value={form.budget_head_id}
                  onChange={e => setForm({ ...form, budget_head_id: e.target.value })}
                  required
                  disabled={form.work_type === 'Deposit_Work'}
                >
                  <option value="">Select...</option>
                  {budgetHeads.map(h => <option key={h.id} value={h.id}>{h.budget_head_code} - {h.budget_head_name}</option>)}
                </Select>
                {form.work_type === 'Deposit_Work' && (
                  <p className="text-xs text-amber-600 mt-1">Budget head is fixed as DW (Deposit Work) for this work type.</p>
                )}
              </FormField>
              <FormField label="Date of Preparation" required>
                <Input type="date" value={form.date_of_preparation} onChange={e => setForm({ ...form, date_of_preparation: e.target.value })} required />
              </FormField>
              <FormField label="Work Description" className="md:col-span-2">
                <Textarea value={form.work_description} onChange={e => setForm({ ...form, work_description: e.target.value })} placeholder="Describe the work..." rows={2} />
              </FormField>
              <FormField label="Notes">
                <Textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} />
              </FormField>
              <FormField label="SLD Enclosed">
                <label className="flex items-center gap-2 cursor-pointer mt-2">
                  <input type="checkbox" checked={form.sld_enclosed} onChange={e => setForm({ ...form, sld_enclosed: e.target.checked })} className="w-4 h-4 text-blue-600 rounded" />
                  <span className="text-sm">Yes, SLD (Single Line Diagram) is enclosed</span>
                </label>
              </FormField>
              {form.sld_enclosed && (
                <FormField label="Upload SLD File" className="md:col-span-2">
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.dwg,.dxf"
                    onChange={e => setSldFile(e.target.files[0])}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                  <p className="text-xs text-gray-500 mt-1">Accepted formats: PDF, JPG, PNG, DWG, DXF (max 10MB)</p>
                  {sldFile && <p className="text-xs text-green-600 mt-1">Selected: {sldFile.name}</p>}
                </FormField>
              )}
            </div>
          </CardContent>
        </Card>

        {/* New Materials */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>New Material Details</CardTitle>
              <Button type="button" size="sm" onClick={() => setMaterials([...materials, EMPTY_MATERIAL()])}>+ Add Material</Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-600 w-8">S.No</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-600">Material Name</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-600 w-20">Unit</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-600 w-28">Quantity</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-600 w-32">Issue Rate (₹)</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-600 w-36">Line Total (₹)</th>
                    <th className="w-10"></th>
                  </tr>
                </thead>
                <tbody>
                  {materials.map((m, idx) => (
                    <tr key={m._id} className="border-b border-gray-100">
                      <td className="px-4 py-2 text-xs text-gray-500">{idx + 1}</td>
                      <td className="px-4 py-2">
                        <Select
                          value={m.material_id || ''}
                          onChange={e => {
                            const mid = e.target.value;
                            if (!mid) { updateMaterial(idx, 'material_id', ''); updateMaterial(idx, 'searchQuery', ''); updateMaterial(idx, 'unit_of_measurement', ''); updateMaterial(idx, 'issue_rate', ''); return; }
                            const mat = rateListMaterials.find(mt => String(mt.id) === mid);
                            if (!mat) return;
                            const rate = mat.current_rates?.[0]?.current_rate ?? mat.issue_rate;
                            const q = Number(materials[idx].quantity) || 0;
                            const updated = [...materials];
                            updated[idx] = { ...updated[idx], material_id: mat.id, material_name: mat.material_name, unit_of_measurement: mat.unit_of_measurement || '', issue_rate: rate, searchQuery: mat.material_name, line_total: q * Number(rate) };
                            setMaterials(updated);
                          }}
                          className="min-w-[180px]"
                        >
                          <option value="">Select from rate list...</option>
                          {rateListMaterials.map(mat => (
                            <option key={mat.id} value={mat.id}>{mat.material_code} — {mat.material_name} ({formatCurrency(mat.current_rates?.[0]?.current_rate ?? mat.issue_rate)})</option>
                          ))}
                        </Select>
                      </td>
                      <td className="px-4 py-2">
                        <Select
                          value={m.unit_of_measurement || ''}
                          onChange={e => updateMaterial(idx, 'unit_of_measurement', e.target.value)}
                          className="w-24"
                        >
                          <option value="">—</option>
                          {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                        </Select>
                      </td>
                      <td className="px-4 py-2">
                        <Input type="number" value={m.quantity} onChange={e => updateMaterial(idx, 'quantity', e.target.value)} placeholder="0" min="0" step="0.001" />
                      </td>
                      <td className="px-4 py-2">
                        <Input type="number" value={m.issue_rate} onChange={e => updateMaterial(idx, 'issue_rate', e.target.value)} placeholder="0.00" min="0" step="0.01" />
                      </td>
                      <td className="px-4 py-2 text-sm font-semibold text-blue-700">{formatCurrency(m.line_total)}</td>
                      <td className="px-4 py-2">
                        <button type="button" onClick={() => setMaterials(materials.filter((_, i) => i !== idx))}
                          className="text-red-400 hover:text-red-600 text-lg font-bold">&times;</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-blue-50 border-t-2 border-blue-200">
                    <td colSpan={5} className="px-4 py-2.5 text-sm font-bold text-right text-gray-700">Grand Total (A):</td>
                    <td className="px-4 py-2.5 text-base font-bold text-blue-800">{formatCurrency(grandTotal)}</td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Dismantled Materials */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Dismantled Material Details</CardTitle>
              <Button type="button" size="sm" variant="secondary" onClick={() => setDismantled([...dismantled, EMPTY_DISMANTLED()])}>+ Add Material</Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {dismantled.length === 0 ? (
              <div className="px-6 py-8 text-center text-gray-400 text-sm">No dismantled materials. Click + Add Material to add.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      {['S.No', 'Material Name', 'Unit', 'Quantity', 'Rate (₹)', 'Line Total (₹)', 'Type', ''].map(h => (
                        <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold text-gray-600">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {dismantled.map((m, idx) => (
                      <tr key={m._id} className="border-b border-gray-100">
                        <td className="px-4 py-2 text-xs text-gray-500">{idx + 1}</td>
                        <td className="px-4 py-2">
                          <Select
                            value={m.material_id || ''}
                            onChange={e => {
                              const mid = e.target.value;
                              if (!mid) { updateDismantled(idx, 'material_id', ''); updateDismantled(idx, 'searchQuery', ''); updateDismantled(idx, 'unit_of_measurement', ''); updateDismantled(idx, 'rate', ''); return; }
                              const mat = rateListMaterials.find(mt => String(mt.id) === mid);
                              if (!mat) return;
                              const rate = mat.current_rates?.[0]?.current_rate ?? mat.issue_rate;
                              const q = Number(dismantled[idx].quantity) || 0;
                              const updated = [...dismantled];
                              updated[idx] = { ...updated[idx], material_id: mat.id, material_name: mat.material_name, unit_of_measurement: mat.unit_of_measurement || '', rate, searchQuery: mat.material_name, line_total: q * Number(rate) };
                              setDismantled(updated);
                            }}
                            className="min-w-[180px]"
                          >
                            <option value="">Select from rate list...</option>
                            {rateListMaterials.map(mat => (
                              <option key={mat.id} value={mat.id}>{mat.material_code} — {mat.material_name}</option>
                            ))}
                          </Select>
                        </td>
                        <td className="px-4 py-2">
                          <Select value={m.unit_of_measurement || ''} onChange={e => updateDismantled(idx, 'unit_of_measurement', e.target.value)} className="w-24">
                            <option value="">—</option>
                            {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                          </Select>
                        </td>
                        <td className="px-4 py-2">
                          <Input type="number" value={m.quantity} onChange={e => updateDismantled(idx, 'quantity', e.target.value)} placeholder="0" min="0" step="0.001" />
                        </td>
                        <td className="px-4 py-2">
                          <Input type="number" value={m.rate} onChange={e => updateDismantled(idx, 'rate', e.target.value)} placeholder="0.00" min="0" step="0.01" />
                        </td>
                        <td className="px-4 py-2 text-sm font-semibold text-blue-700">{formatCurrency(m.line_total)}</td>
                        <td className="px-4 py-2">
                          <Select value={m.material_type} onChange={e => updateDismantled(idx, 'material_type', e.target.value)} className="w-32">
                            <option value="Transformer">Transformer</option>
                            <option value="Line_Material">Line Material</option>
                          </Select>
                        </td>
                        <td className="px-4 py-2">
                          <button type="button" onClick={() => setDismantled(dismantled.filter((_, i) => i !== idx))}
                            className="text-red-400 hover:text-red-600 text-lg font-bold">&times;</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-amber-50 border-t-2 border-amber-200">
                      <td colSpan={5} className="px-4 py-2.5 text-sm font-bold text-right text-gray-700">Dismantled Total:</td>
                      <td className="px-4 py-2.5 text-base font-bold text-amber-700">{formatCurrency(dismantledTotal)}</td>
                      <td colSpan={2}></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* JPR5-969 Summary */}
        <Card>
          <CardHeader><CardTitle>Estimate Summary (JPR5-969)</CardTitle></CardHeader>
          <CardContent>
            <div className="bg-gray-50 rounded-lg p-4 font-mono text-sm space-y-1">
              <div className="flex justify-between"><span>A = New Material Cost</span><span className="font-bold">{formatCurrency(A)}</span></div>
              <div className="flex justify-between text-gray-500"><span>B = Labour Cost (10% of A)</span><span>{formatCurrency(B)}</span></div>
              <div className="flex justify-between text-gray-500"><span>C = Civil Work (10% of A)</span><span>{formatCurrency(C)}</span></div>
              <div className="flex justify-between text-gray-500"><span>I = Dismantled Cost (10% of Dismantled)</span><span>{formatCurrency(I)}</span></div>
              <div className="flex justify-between border-t border-gray-300 pt-1 font-bold"><span>D = A + B + C + I</span><span>{formatCurrency(D)}</span></div>
              <div className="flex justify-between text-gray-500"><span>F = Overhead Charges (20% of D)</span><span>{formatCurrency(F)}</span></div>
              <div className="flex justify-between font-bold text-blue-800 text-base border-t border-gray-300 pt-1"><span>G = Total Estimate Cost</span><span>{formatCurrency(G)}</span></div>
              {dismantled.length > 0 && (
                <>
                  <div className="border-t border-gray-300 mt-2 pt-2 text-gray-500">
                    <div className="flex justify-between"><span>Transformer Rebate (50%)</span><span>-{formatCurrency(tCost * 0.5)}</span></div>
                    <div className="flex justify-between"><span>Line Material Rebate (25%)</span><span>-{formatCurrency(lCost * 0.25)}</span></div>
                  </div>
                  <div className="flex justify-between font-bold text-green-700 text-base border-t border-gray-300 pt-1"><span>Net Estimate Cost</span><span>{formatCurrency(netCost)}</span></div>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex gap-3">
          <Button type="submit" loading={saving} size="lg">{id ? 'Update Estimate' : 'Save Estimate'}</Button>
          <Button type="button" variant="secondary" size="lg" onClick={() => navigate('/estimates')}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}
