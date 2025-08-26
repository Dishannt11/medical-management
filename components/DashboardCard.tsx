
import React from 'react';

interface DashboardCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  colorClass: string;
}

const DashboardCard: React.FC<DashboardCardProps> = ({ title, value, icon, colorClass }) => {
  return (
    <div className="flex items-center px-5 py-6 bg-white rounded-lg shadow-md">
      <div className={`p-3 rounded-full ${colorClass} bg-opacity-75`}>
        {icon}
      </div>
      <div className="mx-5">
        <h4 className="text-2xl font-semibold text-gray-700">{value}</h4>
        <div className="text-gray-500">{title}</div>
      </div>
    </div>
  );
};

export default DashboardCard;
