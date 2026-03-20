export const formatCurrency = (amount) => {
  if (amount === null || amount === undefined) return '₹ 0.00';
  return `₹ ${Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export const formatDate = (date) => {
  if (!date) return '-';
  return new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

export const formatDateInput = (date) => {
  if (!date) return '';
  return new Date(date).toISOString().split('T')[0];
};

export const getStatusColor = (status) => {
  const map = {
    Draft: 'bg-gray-100 text-gray-700',
    Submitted_to_AE: 'bg-yellow-100 text-yellow-800',
    Submitted_to_EE: 'bg-orange-100 text-orange-800',
    Submitted_to_SE: 'bg-purple-100 text-purple-800',
    Approved_by_AE: 'bg-blue-100 text-blue-700',
    Approved_by_EE: 'bg-indigo-100 text-indigo-700',
    Approved_by_AO: 'bg-indigo-100 text-indigo-700',
    Submitted_to_AO: 'bg-purple-100 text-purple-700',
    Sanctioned: 'bg-green-100 text-green-700',
    Rejected: 'bg-red-100 text-red-700',
    Active: 'bg-emerald-100 text-emerald-700',
    Partial: 'bg-amber-100 text-amber-800',
    Closed: 'bg-gray-200 text-gray-600',
    Cancelled: 'bg-red-100 text-red-700',
    Pending: 'bg-yellow-100 text-yellow-700',
    Debited: 'bg-green-100 text-green-700',
    Material_Issued: 'bg-green-100 text-green-700',
    Partially_Issued: 'bg-blue-100 text-blue-700',
    Submitted_to_ACOS: 'bg-purple-100 text-purple-700',
    Submitted_to_AO: 'bg-teal-100 text-teal-800',
    Cleared_by_AO: 'bg-emerald-100 text-emerald-800',
    Partially_Paid: 'bg-amber-100 text-amber-800',
    Complete_Paid: 'bg-green-100 text-green-700',
    Forward_to_EE: 'bg-blue-100 text-blue-700',
    Forward_to_SE: 'bg-purple-100 text-purple-700',
    Sanction: 'bg-green-100 text-green-700',
    Reject: 'bg-red-100 text-red-700',
  };
  return map[status] || 'bg-gray-100 text-gray-700';
};

export const formatStatus = (status) => {
  if (!status) return '-';
  return status.replace(/_/g, ' ');
};

export const getCurrentFinancialYear = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  return month >= 4 ? `${year}-${String(year + 1).slice(-2)}` : `${year - 1}-${String(year).slice(-2)}`;
};

export const getDesignationLabel = (designation) => {
  const map = {
    JE: 'Junior Engineer',
    AE: 'Assistant Engineer',
    EE: 'Executive Engineer',
    AO: 'Accounts Officer',
    SE: 'Superintending Engineer',
    ACOS: 'Assistant Custodian of Stores',
    ADMIN: 'System Administrator',
  };
  return map[designation] || designation;
};
