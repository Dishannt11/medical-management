import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminIcon, InventoryIcon } from '../components/icons'; // Assuming worker icon can be inventory icon

const Welcome: React.FC = () => {
  const navigate = useNavigate();

  const handleRoleSelection = (role: 'admin' | 'worker') => {
    navigate('/auth', { state: { role } });
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100">
      <div className="text-center mb-12">
        <h1 className="text-5xl font-bold text-primary">Welcome to MediSync</h1>
        <p className="mt-4 text-xl text-gray-600">Your Modern Medical Management System</p>
      </div>
      <div className="w-full max-w-4xl mx-auto">
        <h2 className="text-2xl font-semibold text-center text-gray-700 mb-6">Please select your role to continue</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Admin Card */}
          <div 
            className="group bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transform hover:-translate-y-2 transition-all duration-300 cursor-pointer"
            onClick={() => handleRoleSelection('admin')}
          >
            <div className="flex flex-col items-center text-center">
              <div className="p-4 bg-primary rounded-full text-white mb-4 group-hover:bg-primary-dark transition-colors">
                <AdminIcon />
              </div>
              <h3 className="text-2xl font-bold text-gray-800">I am an Admin</h3>
              <p className="mt-2 text-gray-500">Access dashboard, reports, and full system management.</p>
            </div>
          </div>

          {/* Worker Card */}
          <div 
            className="group bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transform hover:-translate-y-2 transition-all duration-300 cursor-pointer"
            onClick={() => handleRoleSelection('worker')}
          >
            <div className="flex flex-col items-center text-center">
               <div className="p-4 bg-secondary rounded-full text-white mb-4 group-hover:bg-accent transition-colors">
                <InventoryIcon />
              </div>
              <h3 className="text-2xl font-bold text-gray-800">I am a Worker</h3>
              <p className="mt-2 text-gray-500">Access inventory and sales modules for daily operations.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Welcome;