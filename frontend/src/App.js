import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { DevicePreferenceProvider } from './context/DevicePreferenceContext';
import DevicePreferencePrompt from './components/DevicePreferencePrompt';

import Login from './pages/Login';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import ChangePassword from './pages/ChangePassword';

// Masters
import UserMaster from './pages/masters/UserMaster';
import BudgetHeadMaster from './pages/masters/BudgetHeadMaster';
import StoreRateMaster from './pages/masters/StoreRateMaster';
import DOPMaster from './pages/masters/DOPMaster';

// Transactions
import EstimateList from './pages/estimates/EstimateList';
import EstimateForm from './pages/estimates/EstimateForm';
import EstimateView from './pages/estimates/EstimateView';
import WIMList from './pages/wim/WIMList';
import WIMForm from './pages/wim/WIMForm';
import IndentList from './pages/indents/IndentList';
import IndentForm from './pages/indents/IndentForm';
import SRNList from './pages/srn/SRNList';
import SRNForm from './pages/srn/SRNForm';
import SINList from './pages/sin/SINList';
import SINForm from './pages/sin/SINForm';

// Store & Accounts
import Inventory from './pages/store/Inventory';
import ATDList from './pages/atd/ATDList';
import ATDForm from './pages/atd/ATDForm';
import AssetList from './pages/assets/AssetList';
import AssetForm from './pages/assets/AssetForm';
import Calculator from './pages/Calculator';

// Reports
import BudgetReport from './pages/reports/BudgetReport';
import WorksReport from './pages/reports/WorksReport';
import InventoryReport from './pages/reports/InventoryReport';
import PendingApprovalsReport from './pages/reports/PendingApprovalsReport';
import AOReports from './pages/reports/AOReports';

function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-800"></div></div>;
  return user ? children : <Navigate to="/login" replace />;
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  return !user ? children : <Navigate to="/dashboard" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <DevicePreferenceProvider>
        <AuthProvider>
          <ToastProvider>
            <DevicePreferencePrompt />
            <Routes>
              <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
              <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path="dashboard" element={<Dashboard />} />
                <Route path="change-password" element={<ChangePassword />} />

                {/* Masters */}
                <Route path="masters/users" element={<UserMaster />} />
                <Route path="masters/budget-heads" element={<BudgetHeadMaster />} />
                <Route path="masters/store-rates" element={<StoreRateMaster />} />
                <Route path="masters/dop" element={<DOPMaster />} />

                {/* Estimates */}
                <Route path="estimates" element={<EstimateList />} />
                <Route path="estimates/new" element={<EstimateForm />} />
                <Route path="estimates/:id/edit" element={<EstimateForm />} />
                <Route path="estimates/:id" element={<EstimateView />} />

                {/* WIM */}
                <Route path="wim" element={<WIMList />} />
                <Route path="wim/new" element={<WIMForm />} />

                {/* Indents */}
                <Route path="indents" element={<IndentList />} />
                <Route path="indents/new" element={<IndentForm />} />

                {/* Store */}
                <Route path="srn" element={<SRNList />} />
                <Route path="srn/new" element={<SRNForm />} />
                <Route path="sin" element={<SINList />} />
                <Route path="sin/new" element={<SINForm />} />
                <Route path="inventory" element={<Inventory />} />

                {/* ATD & Assets */}
                <Route path="atd" element={<ATDList />} />
                <Route path="atd/new" element={<ATDForm />} />
                <Route path="assets" element={<AssetList />} />
                <Route path="assets/new" element={<AssetForm />} />

                {/* Calculator */}
                <Route path="calculator" element={<Calculator />} />

                {/* Reports */}
                <Route path="reports/budget" element={<BudgetReport />} />
                <Route path="reports/works" element={<WorksReport />} />
                <Route path="reports/inventory" element={<InventoryReport />} />
                <Route path="reports/pending-approvals" element={<PendingApprovalsReport />} />
                <Route path="reports/ao-registers" element={<AOReports />} />
              </Route>
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </DevicePreferenceProvider>
    </BrowserRouter>
  );
}
