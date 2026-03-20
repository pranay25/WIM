import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { FormField, Input, Select } from '../../components/ui/FormField';
import PageHeader from '../../components/PageHeader';
import { getDesignationLabel, formatDate } from '../../utils/helpers';

const DESIGNATIONS = ['JE', 'AE', 'EE', 'AO', 'SE', 'ACOS', 'ADMIN'];
const EMPTY_FORM = { employee_id: '', first_name: '', last_name: '', designation: '', department: '', mobile_number: '', email: '', password: '', reporting_to: '' };

export default function UserMaster() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const toast = useToast();

  const fetchUsers = async () => {
    try {
      const res = await api.get('/users');
      setUsers(res.data.data);
    } catch (err) {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const openCreate = () => { setForm(EMPTY_FORM); setEditUser(null); setModalOpen(true); };
  const openEdit = (u) => {
    setForm({ ...u, password: '' });
    setEditUser(u);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const reportingTo = form.reporting_to === '' || form.reporting_to == null
        ? null
        : parseInt(String(form.reporting_to), 10);
      const data = {
        employee_id: form.employee_id,
        first_name: form.first_name,
        last_name: form.last_name,
        designation: form.designation,
        department: form.department,
        mobile_number: form.mobile_number,
        email: form.email,
        password: form.password,
        reporting_to: Number.isFinite(reportingTo) && reportingTo > 0 ? reportingTo : null,
      };
      if (editUser) {
        await api.put(`/users/${editUser.id}`, data);
        toast.success('User updated successfully');
      } else {
        await api.post('/users', data);
        toast.success('User created successfully');
      }
      setModalOpen(false);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save user');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (id) => {
    if (!window.confirm('Deactivate this user?')) return;
    try {
      await api.delete(`/users/${id}`);
      toast.success('User deactivated');
      fetchUsers();
    } catch (err) {
      toast.error('Failed to deactivate user');
    }
  };

  const filtered = users.filter(u =>
    `${u.first_name} ${u.last_name} ${u.employee_id} ${u.email}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <PageHeader
        title="User Master"
        subtitle="Manage system users and their roles"
        actions={<Button onClick={openCreate}>+ Add User</Button>}
      />

      <Card>
        <div className="p-4 border-b border-gray-100 flex items-center gap-3">
          <Input
            placeholder="Search by name, ID or email..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="max-w-xs"
          />
          <span className="text-sm text-gray-500">{filtered.length} users</span>
        </div>

        {loading ? (
          <div className="p-8 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-800 mx-auto"></div></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-blue-800 text-white">
                  {['Emp ID', 'Name', 'Designation', 'Department', 'Email', 'Mobile', 'Status', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(u => (
                  <tr key={u.id} className="border-b border-gray-100 hover:bg-blue-50">
                    <td className="px-4 py-2.5 text-xs font-mono font-semibold text-blue-700">{u.employee_id}</td>
                    <td className="px-4 py-2.5 text-sm font-medium">{u.first_name} {u.last_name}</td>
                    <td className="px-4 py-2.5">
                      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded font-semibold">{u.designation}</span>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-gray-600">{u.department}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-600">{u.email}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-600">{u.mobile_number}</td>
                    <td className="px-4 py-2.5">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${u.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex gap-1">
                        <Button variant="outline" size="sm" onClick={() => openEdit(u)}>Edit</Button>
                        {u.is_active && (
                          <Button variant="danger" size="sm" onClick={() => handleDeactivate(u.id)}>Deactivate</Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editUser ? 'Edit User' : 'Add User'} size="lg">
        <form onSubmit={handleSave} className="grid grid-cols-2 gap-4">
          <FormField label="Employee ID" required>
            <Input value={form.employee_id} onChange={e => setForm({ ...form, employee_id: e.target.value })} required disabled={!!editUser} />
          </FormField>
          <FormField label="Designation" required>
            <Select value={form.designation} onChange={e => setForm({ ...form, designation: e.target.value })} required>
              <option value="">Select...</option>
              {DESIGNATIONS.map(d => <option key={d} value={d}>{getDesignationLabel(d)} ({d})</option>)}
            </Select>
          </FormField>
          <FormField label="First Name" required>
            <Input value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} required />
          </FormField>
          <FormField label="Last Name" required>
            <Input value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} required />
          </FormField>
          <FormField label="Email" required>
            <Input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
          </FormField>
          <FormField label="Mobile Number" required>
            <Input value={form.mobile_number} onChange={e => setForm({ ...form, mobile_number: e.target.value })} required />
          </FormField>
          <FormField label="Department" required>
            <Input value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} required />
          </FormField>
          <FormField label="Reports To">
            <Select value={form.reporting_to || ''} onChange={e => setForm({ ...form, reporting_to: e.target.value })}>
              <option value="">None</option>
              {users.filter(u => u.id !== editUser?.id).map(u => (
                <option key={u.id} value={u.id}>{u.first_name} {u.last_name} ({u.designation})</option>
              ))}
            </Select>
          </FormField>
          <FormField label={editUser ? 'New Password (leave blank to keep)' : 'Password'} required={!editUser} className="col-span-2">
            <Input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required={!editUser} placeholder={editUser ? 'Leave blank to keep current' : 'Enter password'} />
          </FormField>
          <div className="col-span-2 flex gap-3 justify-end">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editUser ? 'Update' : 'Create'} User</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
