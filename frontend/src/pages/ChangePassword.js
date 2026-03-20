import React, { useState } from 'react';
import api from '../utils/api';
import { useToast } from '../context/ToastContext';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { FormField, Input } from '../components/ui/FormField';
import PageHeader from '../components/PageHeader';

export default function ChangePassword() {
  const [form, setForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.new_password !== form.confirm_password) {
      toast.error('New passwords do not match');
      return;
    }
    if (form.new_password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    try {
      await api.post('/auth/change-password', {
        current_password: form.current_password,
        new_password: form.new_password,
      });
      toast.success('Password changed successfully');
      setForm({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md">
      <PageHeader title="Change Password" subtitle="Update your account password" />
      <Card>
        <CardHeader><CardTitle>Change Password</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label="Current Password" required>
              <Input type="password" value={form.current_password} onChange={e => setForm({ ...form, current_password: e.target.value })} required />
            </FormField>
            <FormField label="New Password" required>
              <Input type="password" value={form.new_password} onChange={e => setForm({ ...form, new_password: e.target.value })} required />
            </FormField>
            <FormField label="Confirm New Password" required>
              <Input type="password" value={form.confirm_password} onChange={e => setForm({ ...form, confirm_password: e.target.value })} required />
            </FormField>
            <Button type="submit" loading={loading} className="w-full">Change Password</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
