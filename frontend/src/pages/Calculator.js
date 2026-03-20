import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { FormField, Input, Textarea } from '../components/ui/FormField';
import PageHeader from '../components/PageHeader';
import { formatCurrency, formatDateInput } from '../utils/helpers';
import api from '../utils/api';
import { useToast } from '../context/ToastContext';

export default function Calculator() {
  const toast = useToast();
  const [form, setForm] = useState({
    estimate_reference_name: '', date: formatDateInput(new Date()),
    a_new_material_cost: '', dismantled_material_total: '',
    transformer_cost: '', line_material_cost: '', remarks: '',
  });
  const [saving, setSaving] = useState(false);

  const A = Number(form.a_new_material_cost) || 0;
  const B = A * 0.10;
  const C = A * 0.10;
  const dismantledTotal = Number(form.dismantled_material_total) || 0;
  const I = dismantledTotal * 0.10;
  const D = A + B + C + I;
  const F = D * 0.20;
  const G = D + F;
  const tCost = Number(form.transformer_cost) || 0;
  const lCost = Number(form.line_material_cost) || 0;
  const tRebate = tCost * 0.50;
  const lRebate = lCost * 0.25;
  const totalRebate = tRebate + lRebate;
  const netCost = G - totalRebate;

  const handleSave = async () => {
    if (!form.estimate_reference_name) { toast.error('Enter estimate reference name'); return; }
    setSaving(true);
    try {
      await api.post('/calculator', form);
      toast.success('Calculation saved');
    } catch { toast.error('Failed to save'); }
    finally { setSaving(false); }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader title="Estimate Calculator (JPR5-969)" subtitle="Reference only — not linked to main workflow" />

      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-800">
        This calculator is for <strong>reference only</strong> and is not linked to the estimate workflow.
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input */}
        <Card>
          <CardHeader><CardTitle>Input Values</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <FormField label="Reference Name" required>
              <Input value={form.estimate_reference_name} onChange={e => setForm({ ...form, estimate_reference_name: e.target.value })} placeholder="e.g. Estimate for Gandhinagar Feeder" />
            </FormField>
            <FormField label="Date">
              <Input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
            </FormField>
            <FormField label="A = New Material Cost (₹)">
              <Input type="number" value={form.a_new_material_cost} onChange={e => setForm({ ...form, a_new_material_cost: e.target.value })} min="0" step="0.01" placeholder="Total new material cost" />
            </FormField>
            <FormField label="Dismantled Material Total (₹)">
              <Input type="number" value={form.dismantled_material_total} onChange={e => setForm({ ...form, dismantled_material_total: e.target.value })} min="0" step="0.01" />
            </FormField>
            <FormField label="Transformer Cost in Dismantled (₹)">
              <Input type="number" value={form.transformer_cost} onChange={e => setForm({ ...form, transformer_cost: e.target.value })} min="0" step="0.01" placeholder="For 50% rebate" />
            </FormField>
            <FormField label="Line Material Cost in Dismantled (₹)">
              <Input type="number" value={form.line_material_cost} onChange={e => setForm({ ...form, line_material_cost: e.target.value })} min="0" step="0.01" placeholder="For 25% rebate" />
            </FormField>
            <FormField label="Remarks">
              <Textarea value={form.remarks} onChange={e => setForm({ ...form, remarks: e.target.value })} />
            </FormField>
            <Button onClick={handleSave} loading={saving} className="w-full">Save Calculation</Button>
          </CardContent>
        </Card>

        {/* Output */}
        <Card>
          <CardHeader><CardTitle>Calculation Result</CardTitle></CardHeader>
          <CardContent>
            <div className="bg-gray-50 rounded-lg p-5 font-mono text-sm space-y-2">
              <div className="flex justify-between"><span className="text-gray-600">A = New Material Cost</span><span className="font-bold">{formatCurrency(A)}</span></div>
              <div className="flex justify-between text-gray-500 border-t border-gray-200 pt-2">
                <span>B = Labour (10% of A)</span><span>{formatCurrency(B)}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>C = Civil Work (10% of A)</span><span>{formatCurrency(C)}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>I = Dismantled Cost (10%)</span><span>{formatCurrency(I)}</span>
              </div>
              <div className="flex justify-between font-bold border-t border-gray-300 pt-2">
                <span>D = A + B + C + I</span><span>{formatCurrency(D)}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>F = Overhead (20% of D)</span><span>{formatCurrency(F)}</span>
              </div>
              <div className="flex justify-between font-bold text-blue-800 text-base border-t-2 border-blue-200 pt-2 mt-2">
                <span>G = Total Estimate Cost</span><span>{formatCurrency(G)}</span>
              </div>

              <div className="border-t border-gray-300 pt-3 mt-2 space-y-1">
                <p className="text-xs font-semibold text-gray-700 uppercase">Rebate to Consumer</p>
                <div className="flex justify-between text-gray-500"><span>Transformer Rebate (50%)</span><span>- {formatCurrency(tRebate)}</span></div>
                <div className="flex justify-between text-gray-500"><span>Line Material Rebate (25%)</span><span>- {formatCurrency(lRebate)}</span></div>
                <div className="flex justify-between font-bold text-purple-700"><span>Total Rebate</span><span>{formatCurrency(totalRebate)}</span></div>
              </div>

              <div className="border-t-2 border-green-200 pt-3 mt-2">
                <div className="flex justify-between font-bold text-green-700 text-lg">
                  <span>Net Estimate Cost</span><span>{formatCurrency(netCost)}</span>
                </div>
                <p className="text-xs text-gray-500 mt-1">(G - Total Rebate)</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
