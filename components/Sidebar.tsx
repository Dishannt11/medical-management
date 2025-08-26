import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { DashboardIcon, InventoryIcon, SalesIcon, ReportsIcon, AdminIcon, LogoutIcon, MedicalLogo, InsightsIcon } from './icons';

const Sidebar: React.FC = () => {
  const { authState, logout } = useAuth();
  const { state } = useData();
  const { settings } = state;
  const userRole = authState.user?.role;

  const navLinkClasses = 'flex items-center mt-4 py-2 px-6 text-gray-100';
  const activeNavLinkClasses = 'bg-primary-dark rounded-lg';
  const commonLinkClass = ({ isActive }: { isActive: boolean }) =>
    `${navLinkClasses} ${isActive ? activeNavLinkClasses : 'hover:bg-accent'}`;

  return (
    <div className="flex flex-col w-64 bg-primary text-white">
      <div className="flex items-center justify-start h-20 shadow-md px-4 space-x-3 overflow-hidden">
        {settings.medicalLogo ? (
          <img src={settings.medicalLogo} alt="Logo" className="h-12 w-12 object-contain flex-shrink-0 rounded-md" />
        ) : (
          <MedicalLogo className="h-10 w-10 flex-shrink-0" />
        )}
        <h1 className="text-xl uppercase font-bold truncate">{settings.medicalName}</h1>
      </div>
      <nav className="flex-1 px-2 py-4">
        {userRole === 'admin' && (
          <NavLink to="/dashboard" className={commonLinkClass}>
            <DashboardIcon />
            <span className="mx-4">Dashboard</span>
          </NavLink>
        )}
        
        <NavLink to="/inventory" className={commonLinkClass}>
          <InventoryIcon />
          <span className="mx-4">Inventory</span>
        </NavLink>
        
        <NavLink to="/sales" className={commonLinkClass}>
          <SalesIcon />
          <span className="mx-4">Sales</span>
        </NavLink>

        {userRole === 'admin' && (
          <>
            <NavLink to="/reports" className={commonLinkClass}>
              <ReportsIcon />
              <span className="mx-4">Reports</span>
            </NavLink>
            <NavLink to="/insights" className={commonLinkClass}>
              <InsightsIcon />
              <span className="mx-4">Insights</span>
            </NavLink>
            <NavLink to="/admin" className={commonLinkClass}>
              <AdminIcon />
              <span className="mx-4">Admin</span>
            </NavLink>
          </>
        )}
      </nav>
      <div className="px-2 py-4">
        <button
          onClick={logout}
          className={`${navLinkClasses} w-full text-left hover:bg-red-700`}
        >
          <LogoutIcon />
          <span className="mx-4">Logout</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;