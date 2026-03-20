import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { formatCurrency } from '../utils/helpers';
import { Card, CardContent } from '../components/ui/Card';

function StatCard({ title, value, sub, icon, color, link }) {
  const content = (
    <div className={`bg-white border-l-4 ${color} rounded-lg p-5 shadow-sm hover:shadow-md transition-shadow`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-gray-500 text-xs font-medium uppercase tracking-wide">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
          {sub && <p className="text-gray-500 text-xs mt-1">{sub}</p>}
        </div>
        <span className="text-2xl">{icon}</span>
      </div>
    </div>
  );
  return link ? <Link to={link}>{content}</Link> : content;
}

function QuickAction({ title, desc, icon, link, color }) {
  return (
    <Link to={link} className={`block p-4 rounded-xl border-2 ${color} hover:shadow-md transition-all`}>
      <div className="flex items-center gap-3">
        <span className="text-2xl">{icon}</span>
        <div>
          <p className="font-semibold text-gray-800 text-sm">{title}</p>
          <p className="text-gray-500 text-xs">{desc}</p>
        </div>
      </div>
    </Link>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [pendingEstimates, setPendingEstimates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, pendingRes] = await Promise.all([
          api.get('/reports/dashboard-stats'),
          api.get('/reports/pending-approvals'),
        ]);
        setStats(statsRes.data.data);
        setPendingEstimates(pendingRes.data.data?.slice(0, 5) || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const getQuickActions = () => {
    const actions = {
      JE: [
        { title: 'New Estimate', desc: 'Create work estimate', icon: '📋', link: '/estimates/new', color: 'border-blue-200 bg-blue-50' },
        { title: 'My Estimates', desc: 'View all estimates', icon: '📂', link: '/estimates', color: 'border-indigo-200 bg-indigo-50' },
        { title: 'New Indent', desc: 'Request materials', icon: '📦', link: '/indents/new', color: 'border-green-200 bg-green-50' },
        { title: 'JPR5-969', desc: 'Estimate calculator', icon: '🧮', link: '/calculator', color: 'border-purple-200 bg-purple-50' },
      ],
      AE: [
        { title: 'Pending Approvals', desc: 'Review estimates', icon: '✅', link: '/estimates', color: 'border-amber-200 bg-amber-50' },
        { title: 'New Estimate', desc: 'Create work estimate', icon: '📋', link: '/estimates/new', color: 'border-blue-200 bg-blue-50' },
        { title: 'Indents', desc: 'Manage indents', icon: '📦', link: '/indents', color: 'border-green-200 bg-green-50' },
        { title: 'WIM Register', desc: 'View WIM records', icon: '📌', link: '/wim', color: 'border-red-200 bg-red-50' },
      ],
      EE: [
        { title: 'Pending Approvals', desc: 'Review from AE', icon: '✅', link: '/estimates', color: 'border-amber-200 bg-amber-50' },
        { title: 'WIM Register', desc: 'View WIM records', icon: '📌', link: '/wim', color: 'border-blue-200 bg-blue-50' },
        { title: 'Budget Report', desc: 'View utilization', icon: '📊', link: '/reports/budget', color: 'border-green-200 bg-green-50' },
        { title: 'Works Report', desc: 'Sub division works', icon: '🏗️', link: '/reports/works', color: 'border-purple-200 bg-purple-50' },
      ],
      AO: [
        { title: 'Generate WIM', desc: 'After sanction', icon: '📌', link: '/wim/new', color: 'border-blue-200 bg-blue-50' },
        { title: 'Pending SIN Debits', desc: 'Process budget debits', icon: '💰', link: '/sin', color: 'border-amber-200 bg-amber-50' },
        { title: 'Budget Heads', desc: 'Manage budget', icon: '💼', link: '/masters/budget-heads', color: 'border-green-200 bg-green-50' },
        { title: 'ATD Register', desc: 'Manage ATDs', icon: '🧾', link: '/atd', color: 'border-purple-200 bg-purple-50' },
      ],
      SE: [
        { title: 'Pending Sanctions', desc: 'High value works', icon: '✅', link: '/estimates', color: 'border-amber-200 bg-amber-50' },
        { title: 'Budget Report', desc: 'Circle level', icon: '📊', link: '/reports/budget', color: 'border-blue-200 bg-blue-50' },
        { title: 'All WIMs', desc: 'Circle WIM list', icon: '📌', link: '/wim', color: 'border-green-200 bg-green-50' },
        { title: 'User Management', desc: 'Manage users', icon: '👥', link: '/masters/users', color: 'border-purple-200 bg-purple-50' },
      ],
      ACOS: [
        { title: 'New SRN', desc: 'Receive materials', icon: '📥', link: '/srn/new', color: 'border-green-200 bg-green-50' },
        { title: 'New SIN', desc: 'Issue materials', icon: '📤', link: '/sin/new', color: 'border-blue-200 bg-blue-50' },
        { title: 'Inventory', desc: 'Stock position', icon: '🏪', link: '/inventory', color: 'border-purple-200 bg-purple-50' },
        { title: 'Pending Indents', desc: 'Process indents', icon: '📦', link: '/indents', color: 'border-amber-200 bg-amber-50' },
      ],
      ADMIN: [
        { title: 'User Management', desc: 'Manage all users', icon: '👥', link: '/masters/users', color: 'border-blue-200 bg-blue-50' },
        { title: 'All Estimates', desc: 'View all estimates', icon: '📋', link: '/estimates', color: 'border-indigo-200 bg-indigo-50' },
        { title: 'WIM Register', desc: 'All WIM records', icon: '📌', link: '/wim', color: 'border-green-200 bg-green-50' },
        { title: 'Budget Heads', desc: 'Manage budgets', icon: '💰', link: '/masters/budget-heads', color: 'border-amber-200 bg-amber-50' },
      ],
    };
    return actions[user?.designation] || [];
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-800"></div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="bg-gradient-to-r from-blue-800 to-blue-900 rounded-xl p-6 text-white">
        <h2 className="text-xl font-bold">Welcome, {user?.first_name} {user?.last_name}!</h2>
        <p className="text-blue-200 text-sm mt-1">{user?.designation} | {user?.department}</p>
        <p className="text-blue-300 text-xs mt-2">{new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Estimates" value={stats.estimates.total} sub={`${stats.estimates.pending} pending`} icon="📋" color="border-blue-500" link="/estimates" />
          <StatCard title="Active WIMs" value={stats.wim.active} sub={`${stats.wim.total} total`} icon="📌" color="border-green-500" link="/wim" />
          <StatCard title="Available Budget" value={formatCurrency(stats.budget.available)} sub={`of ${formatCurrency(stats.budget.total_sanctioned)}`} icon="💰" color="border-amber-500" />
          <StatCard title="Pending Debits" value={stats.store.pending_debits} sub={`${stats.store.sins} SINs issued`} icon="🧾" color="border-red-500" link="/sin" />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <div className="lg:col-span-1">
          <h3 className="text-base font-semibold text-gray-900 mb-3">Quick Actions</h3>
          <div className="space-y-3">
            {getQuickActions().map((action, i) => (
              <QuickAction key={i} {...action} />
            ))}
          </div>
        </div>

        {/* Pending Approvals */}
        <div className="lg:col-span-2">
          <h3 className="text-base font-semibold text-gray-900 mb-3">
            Pending Approvals {pendingEstimates.length > 0 && <span className="ml-2 bg-red-100 text-red-700 text-xs px-2 py-0.5 rounded-full">{pendingEstimates.length}</span>}
          </h3>
          {pendingEstimates.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-gray-400">
                <span className="text-4xl block mb-2">✓</span>
                No pending approvals
              </CardContent>
            </Card>
          ) : (
            <Card>
              <div className="overflow-hidden">
                <table className="w-full">
                  <thead>
                    <tr className="bg-blue-800 text-white">
                      <th className="text-left px-4 py-2.5 text-xs font-semibold">Estimate No</th>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold">Work Name</th>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold">Amount</th>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingEstimates.map(est => (
                      <tr key={est.id} className="border-b border-gray-100 hover:bg-blue-50">
                        <td className="px-4 py-2.5 text-xs font-mono text-blue-700">
                          <Link to={`/estimates/${est.id}`} className="hover:underline">{est.estimate_number}</Link>
                        </td>
                        <td className="px-4 py-2.5 text-xs text-gray-800 max-w-xs truncate">{est.work_name}</td>
                        <td className="px-4 py-2.5 text-xs font-semibold">{formatCurrency(est.grand_total)}</td>
                        <td className="px-4 py-2.5">
                          <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">
                            {est.approval_status?.replace(/_/g, ' ')}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-4 py-3 border-t border-gray-100 bg-gray-50">
                <Link to="/estimates" className="text-xs text-blue-700 hover:underline font-medium">View all estimates →</Link>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Budget Overview */}
      {stats && ['AO', 'SE', 'EE', 'ADMIN'].includes(user?.designation) && (
        <Card>
          <div className="px-6 py-4 border-b border-gray-100">
            <h3 className="text-base font-semibold text-gray-900">Budget Overview</h3>
          </div>
          <CardContent>
            <div className="grid grid-cols-3 gap-6 text-center">
              <div>
                <p className="text-xs text-gray-500 uppercase">Total Sanctioned</p>
                <p className="text-xl font-bold text-blue-800 mt-1">{formatCurrency(stats.budget.total_sanctioned)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase">Provisional Debit</p>
                <p className="text-xl font-bold text-amber-600 mt-1">{formatCurrency(stats.budget.provisional_debit)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase">Available Balance</p>
                <p className="text-xl font-bold text-green-600 mt-1">{formatCurrency(stats.budget.available)}</p>
              </div>
            </div>
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                <span>Budget Utilization</span>
                <span>{stats.budget.total_sanctioned > 0 ? ((stats.budget.provisional_debit / stats.budget.total_sanctioned) * 100).toFixed(1) : 0}%</span>
              </div>
              <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-600 rounded-full transition-all"
                  style={{ width: `${stats.budget.total_sanctioned > 0 ? Math.min((stats.budget.provisional_debit / stats.budget.total_sanctioned) * 100, 100) : 0}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
