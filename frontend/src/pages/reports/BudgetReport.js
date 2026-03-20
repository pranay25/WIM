import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/ui/Card';
import { Input, Select } from '../../components/ui/FormField';
import PageHeader from '../../components/PageHeader';
import { formatCurrency, getCurrentFinancialYear } from '../../utils/helpers';

export default function BudgetReport() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fy, setFy] = useState(getCurrentFinancialYear());
  const toast = useToast();

  const fetch = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reports/budget-utilization', { params: { financial_year: fy } });
      setData(res.data.data);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, [fy]);

  const totals = data.reduce((acc, h) => ({
    sanctioned: acc.sanctioned + h.sanctioned_amount,
    provisional: acc.provisional + h.provisional_debit,
    final: acc.final + h.final_debit,
    available: acc.available + h.available_balance,
  }), { sanctioned: 0, provisional: 0, final: 0, available: 0 });

  return (
    <div>
      <PageHeader title="Budget Utilization Report" subtitle="Financial Year wise budget status" />
      <div className="flex gap-3 mb-4">
        <Input value={fy} onChange={e => setFy(e.target.value)} className="w-32" placeholder="2025-26" />
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Sanctioned', value: totals.sanctioned, color: 'text-blue-800' },
          { label: 'Provisional Debit', value: totals.provisional, color: 'text-amber-600' },
          { label: 'Final Debit', value: totals.final, color: 'text-red-600' },
          { label: 'Available Balance', value: totals.available, color: 'text-green-600' },
        ].map(s => (
          <div key={s.label} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
            <p className="text-xs text-gray-500 uppercase">{s.label}</p>
            <p className={`text-xl font-bold mt-1 ${s.color}`}>{formatCurrency(s.value)}</p>
          </div>
        ))}
      </div>

      <Card>
        {loading ? <div className="p-8 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-800 mx-auto"></div></div> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-blue-800 text-white">
                  {['Code', 'Budget Head Name', 'FY', 'Sanctioned', 'Provisional Debit', 'Final Debit', 'Available', 'Utilization%'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map(h => (
                  <tr key={h.id} className="border-b border-gray-100 hover:bg-blue-50">
                    <td className="px-4 py-2.5 text-xs font-mono font-bold text-blue-700">{h.budget_head_code}</td>
                    <td className="px-4 py-2.5 text-sm">{h.budget_head_name}</td>
                    <td className="px-4 py-2.5 text-xs">{h.financial_year}</td>
                    <td className="px-4 py-2.5 text-xs font-semibold">{formatCurrency(h.sanctioned_amount)}</td>
                    <td className="px-4 py-2.5 text-xs text-amber-700">{formatCurrency(h.provisional_debit)}</td>
                    <td className="px-4 py-2.5 text-xs text-red-700">{formatCurrency(h.final_debit)}</td>
                    <td className="px-4 py-2.5 text-xs font-bold text-green-700">{formatCurrency(h.available_balance)}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden w-20">
                          <div className="h-full bg-blue-600 rounded-full" style={{ width: `${Math.min(parseFloat(h.utilization_percent), 100)}%` }} />
                        </div>
                        <span className="text-xs font-semibold">{h.utilization_percent}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
