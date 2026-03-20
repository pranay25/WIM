import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDevicePreference } from '../context/DevicePreferenceContext';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { isMobileLayout } = useDevicePreference();

  const inputClass = isMobileLayout
    ? 'w-full border border-gray-300 rounded-lg px-4 py-3.5 text-base min-h-[48px] focus:outline-none focus:ring-2 focus:ring-blue-500'
    : 'w-full border border-gray-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';
  const btnClass = isMobileLayout
    ? 'text-xs bg-blue-50 hover:bg-blue-100 text-blue-700 py-3 px-2 rounded font-medium transition-colors min-h-[44px]'
    : 'text-xs bg-blue-50 hover:bg-blue-100 text-blue-700 py-1.5 px-2 rounded font-medium transition-colors';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form.email, form.password);
      toast.success('Login successful! Welcome.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const quickLogins = [
    { label: 'SE', email: 'se@jvvnl.com' },
    { label: 'EE', email: 'ee@jvvnl.com' },
    { label: 'AO', email: 'ao@jvvnl.com' },
    { label: 'AE', email: 'ae@jvvnl.com' },
    { label: 'ACOS', email: 'acos@jvvnl.com' },
    { label: 'JE', email: 'je@jvvnl.com' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-yellow-400 rounded-full mb-4">
            <span className="text-3xl">⚡</span>
          </div>
          <h1 className="text-white text-2xl font-bold">Jhalawar Vidyut Vitran Nigam Limited</h1>
          <p className="text-blue-300 text-sm mt-1">Works Management System (WMS)</p>
        </div>

        {/* Form */}
        <div className={`bg-white rounded-2xl shadow-2xl ${isMobileLayout ? 'p-5' : 'p-8'}`}>
          <h2 className={`font-bold text-gray-900 mb-6 ${isMobileLayout ? 'text-lg' : 'text-xl'}`}>Sign In</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                placeholder="your.email@jvvnl.com"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input
                type="password"
                required
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full bg-blue-800 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 ${isMobileLayout ? 'py-4 min-h-[52px] text-base' : 'py-3'}`}
            >
              {loading && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* Demo credentials */}
          <div className="mt-6 pt-6 border-t border-gray-100">
            <p className="text-xs text-gray-500 mb-3 text-center">Demo login (Password: Admin@123)</p>
            <div className="grid grid-cols-3 gap-2">
              {quickLogins.map(q => (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => setForm({ email: q.email, password: 'Admin@123' })}
                  className={btnClass}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="text-center text-blue-400 text-xs mt-6">
          © 2025-26 Jhalawar WMS | JVVNL
        </p>
      </div>
    </div>
  );
}
