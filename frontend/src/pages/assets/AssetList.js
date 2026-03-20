import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import PageHeader from '../../components/PageHeader';
import { formatCurrency, formatDate } from '../../utils/helpers';

export default function AssetList() {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    api.get('/assets').then(r => setAssets(r.data.data)).catch(() => toast.error('Failed')).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHeader title="Asset Register"
        actions={<Link to="/assets/new"><Button>+ New Asset</Button></Link>}
      />
      <Card>
        {loading ? <div className="p-8 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-800 mx-auto"></div></div> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-blue-800 text-white">
                  {['Asset No', 'Asset Name', 'Value', 'Budget Head', 'Capitalization Date', 'Status'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {assets.map(a => (
                  <tr key={a.id} className="border-b border-gray-100 hover:bg-blue-50">
                    <td className="px-4 py-2.5 text-xs font-mono font-bold text-blue-700">{a.asset_number}</td>
                    <td className="px-4 py-2.5 text-sm">{a.asset_name}</td>
                    <td className="px-4 py-2.5 text-sm font-bold">{formatCurrency(a.asset_value)}</td>
                    <td className="px-4 py-2.5 text-xs">{a.budget_head?.budget_head_code}</td>
                    <td className="px-4 py-2.5 text-xs">{formatDate(a.date_of_capitalization)}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={a.asset_status} /></td>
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
