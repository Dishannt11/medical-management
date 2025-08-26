import React from 'react';
import { useData } from '../context/DataContext';
import { EXPIRATION_WARNING_DAYS, LOW_STOCK_THRESHOLD } from '../constants';
import DashboardCard from '../components/DashboardCard';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const Dashboard: React.FC = () => {
  const { state } = useData();
  const { medicines, sales } = state;

  const totalSales = sales.reduce((sum, sale) => sum + sale.totalPrice, 0);
  const totalProfit = sales.reduce((sum, sale) => sum + sale.profit, 0);

  const lowStockItems = medicines.filter(med => med.stock <= LOW_STOCK_THRESHOLD);
  
  const today = new Date();
  const warningDate = new Date();
  warningDate.setDate(today.getDate() + EXPIRATION_WARNING_DAYS);

  const expiringSoonItems = medicines.filter(med => {
      const expiry = new Date(med.expiryDate);
      return expiry <= warningDate && expiry >= today;
  });

  const expiredItems = medicines.filter(med => new Date(med.expiryDate) < today);

  // Prepare data for sales chart (last 7 days)
  const salesByDay = sales.reduce<Record<string, number>>((acc, sale) => {
    const date = new Date(sale.date).toLocaleDateString();
    if (!acc[date]) {
      acc[date] = 0;
    }
    acc[date] += sale.totalPrice;
    return acc;
  }, {});

  const chartData = Object.entries(salesByDay).map(([date, salesValue]) => ({
      date,
      sales: Number(salesValue.toFixed(2))
  })).slice(0, 7).reverse();

  return (
    <div>
      <h3 className="text-3xl font-medium text-gray-700">Dashboard</h3>
      <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <DashboardCard title="Total Medicines" value={medicines.length} colorClass="bg-blue-200 text-blue-600" icon={<svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"></path></svg>} />
        <DashboardCard title="Total Sales" value={`₹${totalSales.toFixed(2)}`} colorClass="bg-green-200 text-green-600" icon={<svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v.01"></path></svg>} />
        <DashboardCard title="Total Profit" value={`₹${totalProfit.toFixed(2)}`} colorClass="bg-indigo-200 text-indigo-600" icon={<svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"></path></svg>} />
        <DashboardCard title="Low Stock Items" value={lowStockItems.length} colorClass="bg-yellow-200 text-yellow-600" icon={<svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>} />
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-md">
            <h4 className="text-xl font-semibold text-gray-700">Recent Sales</h4>
            <div className="mt-4" style={{width: '100%', height: 300}}>
                <ResponsiveContainer>
                    <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip formatter={(value: number) => `₹${value.toFixed(2)}`} />
                        <Legend />
                        <Bar dataKey="sales" fill="#42A5F5" />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
            <h4 className="text-xl font-semibold text-gray-700">Alerts</h4>
            <div className="mt-4">
              <h5 className="font-semibold text-danger">Expired Items ({expiredItems.length})</h5>
              <ul className="list-disc list-inside text-sm text-gray-600 max-h-20 overflow-y-auto">
                {expiredItems.map(item => <li key={item.id}>{item.name} ({item.stock} left)</li>)}
              </ul>
              
              <h5 className="mt-4 font-semibold text-warning">Expiring Soon ({expiringSoonItems.length})</h5>
              <ul className="list-disc list-inside text-sm text-gray-600 max-h-20 overflow-y-auto">
                {expiringSoonItems.map(item => <li key={item.id}>{item.name} (Expires: {item.expiryDate})</li>)}
              </ul>
              
              <h5 className="mt-4 font-semibold text-yellow-600">Low Stock Items ({lowStockItems.length})</h5>
              <ul className="list-disc list-inside text-sm text-gray-600 max-h-20 overflow-y-auto">
                {lowStockItems.map(item => <li key={item.id}>{item.name} ({item.stock} left)</li>)}
              </ul>
            </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;