import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/ui/Card';
import PageHeader from '../../components/PageHeader';
import { formatCurrency } from '../../utils/helpers';

export default function InventoryReport() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    api.get('/reports/inventory').then(r => setData(r.data.data)).catch(() => toast.error('Failed')).finally(() => setLoading(false));
  }, []);

  const totalValue = data.reduce((s, i) => s + i.stock_value, 0);

  return (
    <div>
      <PageHeader title="Inventory Report" subtitle={`Total Stock Value: ${formatCurrency(totalValue)}`} />
      <Card>
        {loading ? <div className="p-8 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-800 mx-auto"></div></div> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-blue-800 text-white">
                  {['Code', 'Material Name', 'Category', 'Unit', 'Opening', 'Received', 'Issued', 'Current Stock', 'Rate', 'Stock Value'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map(i => (
                  <tr key={i.material_code} className="border-b border-gray-100 hover:bg-blue-50">
                    <td className="px-4 py-2.5 text-xs font-mono text-blue-700">{i.material_code}</td>
                    <td className="px-4 py-2.5 text-sm">{i.material_name}</td>
                    <td className="px-4 py-2.5 text-xs">{i.category}</td>
                    <td className="px-4 py-2.5 text-xs">{i.unit}</td>
                    <td className="px-4 py-2.5 text-xs">{i.opening_stock}</td>
                    <td className="px-4 py-2.5 text-xs text-green-600">{i.received}</td>
                    <td className="px-4 py-2.5 text-xs text-red-600">{i.issued}</td>
                    <td className="px-4 py-2.5 text-sm font-bold">{i.current_stock}</td>
                    <td className="px-4 py-2.5 text-xs">{formatCurrency(i.current_rate)}</td>
                    <td className="px-4 py-2.5 text-xs font-semibold">{formatCurrency(i.stock_value)}</td>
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
