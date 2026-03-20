import React, { useState } from 'react';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import PageHeader from '../../components/PageHeader';

const REPORTS = [
  { id: 'atd', label: 'ATD Register', path: '/reports/export/atd-register' },
  { id: 'asset', label: 'Asset Register', path: '/reports/export/asset-register' },
  { id: 'wim', label: 'WIM Register', path: '/reports/export/wim-register' },
  { id: 'sin', label: 'SIN Register', path: '/reports/export/sin-register' },
  { id: 'srn', label: 'SRN Register', path: '/reports/export/srn-register' },
];

export default function AOReports() {
  const [loading, setLoading] = useState(null);
  const toast = useToast();
  const { user } = useAuth();
  const baseURL = api.defaults.baseURL || 'http://localhost:5000/api';

  const downloadExport = async (path, format) => {
    const key = `${path}-${format}`;
    setLoading(key);
    try {
      const token = localStorage.getItem('wms_token');
      const url = `${baseURL}${path}?format=${format}`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      if (!res.ok) {
        // Try to get error message from response
        let errorMsg = res.statusText;
        try {
          const errorData = await res.json();
          errorMsg = errorData.message || errorMsg;
        } catch (e) {
          // If response is not JSON, use statusText
        }
        throw new Error(errorMsg);
      }
      
      const blob = await res.blob();
      const name = res.headers.get('Content-Disposition')?.match(/filename="?([^";]+)"?/)?.[1] || `export.${format}`;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      URL.revokeObjectURL(a.href);
      toast.success(`Downloaded ${format.toUpperCase()}`);
    } catch (err) {
      console.error('Export error:', err);
      toast.error(err.message || 'Download failed');
    } finally {
      setLoading(null);
    }
  };

  const downloadDatabase = async (format) => {
    setLoading('db-' + format);
    try {
      const res = await api.get('/reports/export/database', { params: { format }, responseType: format === 'csv' ? 'blob' : 'json' });
      if (format === 'csv') {
        const url = URL.createObjectURL(res.data);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'WMS_Database_Export.csv';
        a.click();
        URL.revokeObjectURL(url);
      } else {
        const data = res.data?.data ?? res.data;
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'WMS_Database_Export.json';
        a.click();
        URL.revokeObjectURL(url);
      }
      toast.success('Database export downloaded');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Export failed');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div>
      <PageHeader title="AO Reports" subtitle="Export ATD, Asset, WIM, SIN & SRN registers to Excel (CSV), PDF" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {REPORTS.map(r => (
          <Card key={r.id}>
            <CardHeader><CardTitle>{r.label}</CardTitle></CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                loading={loading === `${r.path}-csv`}
                onClick={() => downloadExport(r.path, 'csv')}
              >
                Export CSV
              </Button>
              <Button
                size="sm"
                variant="secondary"
                loading={loading === `${r.path}-pdf`}
                onClick={() => downloadExport(r.path, 'pdf')}
              >
                Export PDF
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {user?.designation === 'ADMIN' && (
        <Card className="mt-6 border-2 border-amber-200">
          <CardHeader><CardTitle>Admin: Export Entire Database</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600 mb-3">Download all schema data as CSV or JSON for backup or migration.</p>
            <div className="flex gap-2">
              <Button variant="secondary" loading={loading === 'db-csv'} onClick={() => downloadDatabase('csv')}>
                Download as CSV
              </Button>
              <Button variant="secondary" loading={loading === 'db-json'} onClick={() => downloadDatabase('json')}>
                Download as JSON
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
