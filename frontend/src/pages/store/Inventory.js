import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/ui/Card';
import PageHeader from '../../components/PageHeader';
import { Input } from '../../components/ui/FormField';
import { formatCurrency } from '../../utils/helpers';

export default function Inventory() {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const toast = useToast();

  useEffect(() => {
    api.get('/inventory').then(r => setInventory(r.data.data)).catch(() => toast.error('Failed to load')).finally(() => setLoading(false));
  }, []);

  const filtered = inventory.filter(i =>
    `${i.material?.material_name} ${i.material_code}`.toLowerCase().includes(search.toLowerCase())
  );

  const totalValue = filtered.reduce((sum, inv) => {
    const stock = Number(inv.opening_stock) + Number(inv.received_quantity) - Number(inv.issued_quantity);
    const rate = inv.material?.current_rates?.[0]?.current_rate || 0;
    return sum + (stock * Number(rate));
  }, 0);

  return (
    <div>
      <PageHeader title="Store Inventory" subtitle="Current stock position of all materials" />

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
          <p className="text-xs text-gray-500 uppercase">Total Items</p>
          <p className="text-2xl font-bold text-gray-900">{filtered.length}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
          <p className="text-xs text-gray-500 uppercase">Low Stock Items</p>
          <p className="text-2xl font-bold text-red-600">{filtered.filter(i => (Number(i.opening_stock) + Number(i.received_quantity) - Number(i.issued_quantity)) < 10).length}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
          <p className="text-xs text-gray-500 uppercase">Total Stock Value</p>
          <p className="text-2xl font-bold text-green-700">{formatCurrency(totalValue)}</p>
        </div>
      </div>

      <Card>
        <div className="p-4 border-b flex items-center gap-3">
          <Input placeholder="Search material..." value={search} onChange={e => setSearch(e.target.value)} className="max-w-xs" />
        </div>
        {loading ? (
          <div className="p-8 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-800 mx-auto"></div></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-blue-800 text-white">
                  {['Code', 'Material Name', 'Category', 'Unit', 'Opening', 'Received', 'Issued', 'Current Stock', 'Current Rate', 'Stock Value'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(inv => {
                  const currentStock = Number(inv.opening_stock) + Number(inv.received_quantity) - Number(inv.issued_quantity);
                  const rate = inv.material?.current_rates?.[0]?.current_rate || 0;
                  const value = currentStock * Number(rate);
                  return (
                    <tr key={inv.id} className={`border-b border-gray-100 hover:bg-blue-50 ${currentStock < 10 ? 'bg-red-50' : ''}`}>
                      <td className="px-4 py-2.5 text-xs font-mono text-blue-700">{inv.material?.material_code}</td>
                      <td className="px-4 py-2.5 text-sm">{inv.material?.material_name}</td>
                      <td className="px-4 py-2.5 text-xs">
                        <span className="bg-purple-100 text-purple-700 px-2 py-0.5 rounded">{inv.material?.material_category}</span>
                      </td>
                      <td className="px-4 py-2.5 text-xs">{inv.unit_of_measurement}</td>
                      <td className="px-4 py-2.5 text-xs">{Number(inv.opening_stock)}</td>
                      <td className="px-4 py-2.5 text-xs text-green-600">{Number(inv.received_quantity)}</td>
                      <td className="px-4 py-2.5 text-xs text-red-600">{Number(inv.issued_quantity)}</td>
                      <td className="px-4 py-2.5">
                        <span className={`text-sm font-bold ${currentStock < 10 ? 'text-red-600' : 'text-gray-900'}`}>{currentStock}</span>
                        {currentStock < 10 && <span className="ml-1 text-xs text-red-500">⚠ Low</span>}
                      </td>
                      <td className="px-4 py-2.5 text-xs">{formatCurrency(rate)}</td>
                      <td className="px-4 py-2.5 text-xs font-semibold">{formatCurrency(value)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
