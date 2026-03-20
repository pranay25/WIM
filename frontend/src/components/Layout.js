import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useDevicePreference } from '../context/DevicePreferenceContext';
import { getDesignationLabel } from '../utils/helpers';

const ALL_ROLES = ['JE', 'AE', 'EE', 'AO', 'SE', 'ACOS', 'ADMIN'];

const NAV_ITEMS = [
  { label: 'Dashboard', icon: '⊞', path: '/dashboard', roles: ALL_ROLES },
  {
    label: 'Masters', icon: '⚙', roles: ALL_ROLES,
    children: [
      { label: 'User Master', path: '/masters/users', roles: ['SE', 'EE', 'ADMIN'] },
      { label: 'Budget Heads', path: '/masters/budget-heads', roles: ['AO', 'SE', 'ADMIN'] },
      { label: 'Store Rate List', path: '/masters/store-rates', roles: ['ACOS', 'AO', 'ADMIN'] },
      { label: 'Delegation of Power', path: '/masters/dop', roles: ['SE', 'ADMIN'] },
    ],
  },
  {
    label: 'Estimates', icon: '📋', roles: ALL_ROLES,
    children: [
      { label: 'All Estimates', path: '/estimates', roles: ALL_ROLES },
      { label: 'New Estimate', path: '/estimates/new', roles: ['JE', 'AE', 'ADMIN'] },
    ],
  },
  { label: 'WIM Register', icon: '📌', path: '/wim', roles: ALL_ROLES },
  {
    label: 'Material Indents', icon: '📦', roles: ALL_ROLES,
    children: [
      { label: 'All Indents', path: '/indents', roles: ALL_ROLES },
      { label: 'New Indent', path: '/indents/new', roles: ['JE', 'AE', 'ADMIN'] },
    ],
  },
  {
    label: 'Store', icon: '🏪', roles: ALL_ROLES,
    children: [
      { label: 'Inventory', path: '/inventory', roles: ALL_ROLES },
      { label: 'Store Receive (SRN)', path: '/srn', roles: ['ACOS', 'AO', 'ADMIN'] },
      { label: 'New SRN', path: '/srn/new', roles: ['ACOS', 'ADMIN'] },
      { label: 'Store Issue (SIN)', path: '/sin', roles: ['ACOS', 'AO', 'ADMIN'] },
      { label: 'New SIN', path: '/sin/new', roles: ['ACOS', 'ADMIN'] },
    ],
  },
  {
    label: 'Accounts', icon: '💰', roles: ALL_ROLES,
    children: [
      { label: 'ATD Register', path: '/atd', roles: ['AO', 'ACOS', 'ADMIN'] },
      { label: 'New ATD', path: '/atd/new', roles: ['AO', 'ADMIN'] },
      { label: 'Asset Register', path: '/assets', roles: ['AO', 'SE', 'ADMIN'] },
    ],
  },
  { label: 'JPR5-969 Calculator', icon: '🧮', path: '/calculator', roles: ALL_ROLES },
  {
    label: 'Reports', icon: '📊', roles: ALL_ROLES,
    children: [
      { label: 'Budget Utilization', path: '/reports/budget', roles: ['AO', 'EE', 'SE', 'ADMIN'] },
      { label: 'Works by Sub Div', path: '/reports/works', roles: ['AE', 'EE', 'SE', 'ADMIN'] },
      { label: 'Inventory Report', path: '/reports/inventory', roles: ['ACOS', 'AO', 'EE', 'SE', 'ADMIN'] },
      { label: 'Pending Approvals', path: '/reports/pending-approvals', roles: ['AE', 'EE', 'AO', 'SE', 'ADMIN'] },
      { label: 'AO Registers (ATD, Asset, WIM, SIN, SRN)', path: '/reports/ao-registers', roles: ['AO', 'ADMIN'] },
    ],
  },
];

function NavItem({ item, userRole, collapsed, onNavigate }) {
  const location = useLocation();
  const [open, setOpen] = useState(false);

  if (!item.roles.includes(userRole)) return null;

  if (item.children) {
    const visibleChildren = item.children.filter(c => c.roles.includes(userRole));
    if (visibleChildren.length === 0) return null;
    const isActive = visibleChildren.some(c => location.pathname.startsWith(c.path));

    return (
      <div>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-colors rounded-lg mx-2 min-h-[44px] md:min-h-0 ${isActive ? 'bg-blue-700 text-white' : 'text-blue-100 hover:bg-blue-700/50'}`}
        >
          <span className="text-base">{item.icon}</span>
          {!collapsed && <><span className="flex-1 text-left">{item.label}</span><span className="text-xs">{open ? '▲' : '▼'}</span></>}
        </button>
        {open && !collapsed && (
          <div className="ml-6 mt-1 space-y-0.5 border-l border-blue-600 pl-3">
            {visibleChildren.map(child => (
              <Link
                key={child.path}
                to={child.path}
                onClick={() => onNavigate?.()}
                className={`block px-3 py-2.5 text-sm rounded transition-colors min-h-[44px] md:min-h-0 md:py-2 flex items-center ${location.pathname === child.path ? 'bg-blue-700 text-white font-semibold' : 'text-blue-200 hover:text-white hover:bg-blue-700/40'}`}
              >
                {child.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <Link
      to={item.path}
      onClick={() => onNavigate?.()}
      className={`flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-colors rounded-lg mx-2 min-h-[44px] md:min-h-0 ${location.pathname === item.path ? 'bg-blue-700 text-white' : 'text-blue-100 hover:bg-blue-700/50'}`}
    >
      <span className="text-base">{item.icon}</span>
      {!collapsed && <span>{item.label}</span>}
    </Link>
  );
}

function SidebarNav({ userRole, collapsed, onNavigate }) {
  return (
    <>
      <nav className="flex-1 py-3 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map((item, i) => (
          <NavItem key={i} item={item} userRole={userRole} collapsed={collapsed} onNavigate={onNavigate} />
        ))}
      </nav>
      <div className="border-t border-blue-700 p-3 space-y-2">
        <LayoutSwitcher />
      </div>
    </>
  );
}

function LayoutSwitcher() {
  const { isMobileLayout, isDesktopLayout, setDeviceMode } = useDevicePreference();
  return (
    <div className="text-center">
      <p className="text-blue-300 text-[10px] uppercase tracking-wide mb-1">Layout</p>
      <div className="flex gap-1 justify-center flex-wrap">
        {isMobileLayout && (
          <button
            type="button"
            onClick={() => setDeviceMode('desktop')}
            className="text-xs text-blue-200 underline hover:text-white px-2 py-1"
          >
            Switch to desktop
          </button>
        )}
        {isDesktopLayout && (
          <button
            type="button"
            onClick={() => setDeviceMode('mobile')}
            className="text-xs text-blue-200 underline hover:text-white px-2 py-1"
          >
            Switch to mobile
          </button>
        )}
      </div>
    </div>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const { isMobileLayout } = useDevicePreference();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (isMobileLayout) setDrawerOpen(false);
  }, [location.pathname, isMobileLayout]);

  const handleLogout = () => { logout(); navigate('/login'); };

  const closeDrawer = () => setDrawerOpen(false);

  const userFooter = (
    <div className="border-t border-blue-700 p-3">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
          {user?.first_name?.[0]}{user?.last_name?.[0]}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-white text-xs font-semibold truncate">{user?.first_name} {user?.last_name}</p>
          <p className="text-blue-300 text-xs">{user?.designation}</p>
        </div>
      </div>
      <div className="flex gap-2">
        <Link to="/change-password" onClick={closeDrawer} className="flex-1 text-center bg-blue-700 hover:bg-blue-600 text-white text-xs py-2.5 px-2 rounded transition-colors min-h-[44px] md:min-h-0 md:py-1.5 flex items-center justify-center">
          🔑 Password
        </Link>
        <button type="button" onClick={handleLogout} className="flex-1 bg-red-700 hover:bg-red-600 text-white text-xs py-2.5 px-2 rounded transition-colors min-h-[44px] md:min-h-0 md:py-1.5">
          ⏻ Logout
        </button>
      </div>
    </div>
  );

  const logoBlock = (showText) => (
    <div className="px-4 py-4 border-b border-blue-700 flex items-center gap-3 flex-shrink-0">
      <div className="w-8 h-8 bg-yellow-400 rounded-full flex items-center justify-center text-blue-900 font-bold text-sm flex-shrink-0">⚡</div>
      {showText && (
        <div>
          <p className="text-white font-bold text-sm leading-tight">JVVNL</p>
          <p className="text-blue-300 text-xs leading-tight">Jhalawar WMS</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex h-screen bg-gray-50 wms-layout-root">
      {isMobileLayout ? (
        <>
          {drawerOpen && (
            <button
              type="button"
              className="fixed inset-0 bg-black/50 z-40"
              aria-label="Close menu"
              onClick={() => setDrawerOpen(false)}
            />
          )}
          <aside
            className={`fixed z-50 inset-y-0 left-0 w-[min(18rem,88vw)] bg-blue-900 flex flex-col shadow-xl transform transition-transform duration-300 ease-out ${
              drawerOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
          >
            {logoBlock(true)}
            <SidebarNav userRole={user?.designation} collapsed={false} onNavigate={closeDrawer} />
            {userFooter}
          </aside>
        </>
      ) : (
        <aside className={`${sidebarOpen ? 'w-64' : 'w-16'} bg-blue-900 flex flex-col transition-all duration-300 overflow-hidden flex-shrink-0`}>
          {logoBlock(sidebarOpen)}
          <nav className="flex-1 py-3 space-y-0.5 overflow-y-auto">
            {NAV_ITEMS.map((item, i) => (
              <NavItem key={i} item={item} userRole={user?.designation} collapsed={!sidebarOpen} />
            ))}
          </nav>
          <div className="border-t border-blue-700 p-3">
            {sidebarOpen ? (
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-semibold">
                  {user?.first_name?.[0]}{user?.last_name?.[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-xs font-semibold truncate">{user?.first_name} {user?.last_name}</p>
                  <p className="text-blue-300 text-xs">{user?.designation}</p>
                </div>
              </div>
            ) : null}
            <div className={`flex ${sidebarOpen ? 'gap-2' : 'flex-col gap-1'}`}>
              <Link to="/change-password" className="flex-1 text-center bg-blue-700 hover:bg-blue-600 text-white text-xs py-1.5 px-2 rounded transition-colors">
                {sidebarOpen ? '🔑 Password' : '🔑'}
              </Link>
              <button type="button" onClick={handleLogout} className="flex-1 bg-red-700 hover:bg-red-600 text-white text-xs py-1.5 px-2 rounded transition-colors">
                {sidebarOpen ? '⏻ Logout' : '⏻'}
              </button>
            </div>
            <div className="mt-3 pt-3 border-t border-blue-800">
              <LayoutSwitcher />
            </div>
          </div>
        </aside>
      )}

      <div
        className={`flex-1 flex flex-col overflow-hidden min-w-0 ${isMobileLayout ? 'pb-[calc(3.5rem+env(safe-area-inset-bottom,0px))]' : ''}`}
      >
        <header className={`bg-white border-b border-gray-200 shadow-sm flex items-center gap-4 flex-shrink-0 ${isMobileLayout ? 'px-3 py-3' : 'px-6 py-3'}`}>
          <button
            type="button"
            onClick={() => (isMobileLayout ? setDrawerOpen(true) : setSidebarOpen(!sidebarOpen))}
            className="text-gray-600 hover:text-gray-900 p-3 -ml-1 rounded-lg hover:bg-gray-100 min-w-[44px] min-h-[44px] flex items-center justify-center md:p-1 md:min-w-0 md:min-h-0"
            aria-label={isMobileLayout ? 'Open menu' : 'Toggle sidebar'}
          >
            <span className="text-xl">☰</span>
          </button>
          <div className="flex-1 min-w-0">
            <h1 className={`text-blue-900 font-bold truncate ${isMobileLayout ? 'text-sm' : 'text-base'}`}>
              Jhalawar Vidyut Vitran Nigam Limited
            </h1>
            <p className={`text-gray-500 truncate ${isMobileLayout ? 'text-[10px]' : 'text-xs'}`}>Works Management System</p>
          </div>
          {!isMobileLayout && (
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-gray-700">{user?.first_name} {user?.last_name}</p>
              <p className="text-xs text-gray-500">{getDesignationLabel(user?.designation)} • {user?.department}</p>
            </div>
          )}
        </header>

        <main className={`flex-1 overflow-y-auto ${isMobileLayout ? 'p-3' : 'p-6'}`}>
          <Outlet />
        </main>
      </div>

      {isMobileLayout && (
        <nav
          className="fixed bottom-0 left-0 right-0 z-30 bg-blue-900 border-t border-blue-700 flex justify-around items-stretch min-h-[3.5rem] shadow-[0_-4px_12px_rgba(0,0,0,0.15)]"
          style={{ paddingBottom: 'max(0px, env(safe-area-inset-bottom, 0px))' }}
        >
          <Link
            to="/dashboard"
            className={`flex-1 flex flex-col items-center justify-center text-[10px] font-medium min-h-[44px] ${location.pathname === '/dashboard' ? 'text-amber-300' : 'text-blue-200'}`}
          >
            <span className="text-lg leading-none mb-0.5">⊞</span>
            Home
          </Link>
          <Link
            to="/estimates"
            className={`flex-1 flex flex-col items-center justify-center text-[10px] font-medium min-h-[44px] ${location.pathname.startsWith('/estimates') ? 'text-amber-300' : 'text-blue-200'}`}
          >
            <span className="text-lg leading-none mb-0.5">📋</span>
            Estimates
          </Link>
          <Link
            to="/wim"
            className={`flex-1 flex flex-col items-center justify-center text-[10px] font-medium min-h-[44px] ${location.pathname.startsWith('/wim') ? 'text-amber-300' : 'text-blue-200'}`}
          >
            <span className="text-lg leading-none mb-0.5">📌</span>
            WIM
          </Link>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex-1 flex flex-col items-center justify-center text-[10px] font-medium text-blue-200 min-h-[44px]"
          >
            <span className="text-lg leading-none mb-0.5">☰</span>
            Menu
          </button>
        </nav>
      )}
    </div>
  );
}
