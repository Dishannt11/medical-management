
import React, { useMemo, useState } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useData } from '../context/DataContext';
import { Sale } from '../types';
import DashboardCard from '../components/DashboardCard';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { DownloadIcon } from '../components/icons';

const Reports: React.FC = () => {
  const { state } = useData();
  const { sales, settings } = state;
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  const getSalesDataForPeriod = (days: number): { totalSales: number; totalProfit: number, totalCost: number } => {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    cutoffDate.setHours(0, 0, 0, 0);

    const periodSales = sales.filter(sale => new Date(sale.date) >= cutoffDate);
    
    return periodSales.reduce((acc, sale) => {
        acc.totalSales += sale.totalPrice;
        acc.totalProfit += sale.profit;
        acc.totalCost += sale.totalCost;
        return acc;
    }, { totalSales: 0, totalProfit: 0, totalCost: 0 });
  };

  const todayData = getSalesDataForPeriod(1);
  const weekData = getSalesDataForPeriod(7);
  const monthData = getSalesDataForPeriod(30);
  const allTimeData = sales.reduce((acc, sale) => {
      acc.totalSales += sale.totalPrice;
      acc.totalProfit += sale.profit;
      acc.totalCost += sale.totalCost;
      return acc;
  }, { totalSales: 0, totalProfit: 0, totalCost: 0 });

  const chartData = useMemo(() => {
    const salesByDate = sales.reduce<Record<string, { date: string; sales: number; profit: number }>>((acc, sale) => {
        const date = new Date(sale.date).toISOString().split('T')[0];
        if(!acc[date]) {
            acc[date] = { date, sales: 0, profit: 0 };
        }
        acc[date].sales += sale.totalPrice;
        acc[date].profit += sale.profit;
        return acc;
    }, {});
    
    return Object.values(salesByDate)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        .map(d => ({...d, sales: Number(d.sales.toFixed(2)), profit: Number(d.profit.toFixed(2))}));
  }, [sales]);
  
  const selectedDateData = useMemo(() => {
    if (!selectedDate) {
        return { totalSales: 0, totalProfit: 0, totalCost: 0, salesCount: 0, salesForDate: [] };
    }
    
    const filteredSales = sales.filter(sale => 
        new Date(sale.date).toISOString().split('T')[0] === selectedDate
    );

    const summary = filteredSales.reduce((acc, sale) => {
        acc.totalSales += sale.totalPrice;
        acc.totalProfit += sale.profit;
        acc.totalCost += sale.totalCost;
        return acc;
    }, { totalSales: 0, totalProfit: 0, totalCost: 0 });

    return { ...summary, salesCount: filteredSales.length, salesForDate: filteredSales };
  }, [sales, selectedDate]);

  const formatCurrency = (value: number) => `₹${value.toFixed(2)}`;

  const calculateProfitMargin = (profit: number, sales: number) => {
      if (sales === 0) return 'N/A';
      const margin = (profit / sales) * 100;
      return `${margin.toFixed(2)}%`;
  };

  const getProfitMarginColor = (profit: number, sales: number) => {
      if (sales === 0) return 'text-gray-500';
      const margin = (profit / sales) * 100;
      if (margin >= 50) return 'text-success font-bold';
      if (margin >= 25) return 'text-green-600';
      if (margin > 0) return 'text-yellow-600';
      return 'text-danger font-bold';
  };

  const handleDownloadDailyPdf = () => {
    if (selectedDateData.salesCount === 0) return;

    const doc = new jsPDF();
    const formattedDate = new Date(selectedDate + 'T00:00:00').toLocaleDateString();

    doc.setFontSize(18);
    doc.text(`${settings.medicalName} - Daily Report`, 14, 22);
    doc.setFontSize(12);
    doc.setTextColor(100);
    doc.text(`Date: ${formattedDate}`, 14, 30);

    // Summary
    doc.setFontSize(10);
    doc.text(`Total Sales: ${formatCurrency(selectedDateData.totalSales)}`, 14, 40);
    doc.text(`Total Profit: ${formatCurrency(selectedDateData.totalProfit)}`, 70, 40);
    doc.text(`Transactions: ${selectedDateData.salesCount}`, 120, 40);

    // Table
    autoTable(doc, {
      startY: 50,
      head: [['Time', 'Customer', 'Medicine', 'Qty', 'Payment', 'Total', 'Profit']],
      body: selectedDateData.salesForDate.map(sale => [
        new Date(sale.date).toLocaleTimeString(),
        sale.customerName || 'Walk-in',
        sale.medicineName,
        sale.quantity,
        sale.paymentMethod.toUpperCase(),
        formatCurrency(sale.totalPrice),
        formatCurrency(sale.profit),
      ]),
      theme: 'striped',
      headStyles: { fillColor: '#0D47A1' },
    });

    doc.save(`daily-report-${selectedDate}.pdf`);
  };

  return (
    <div>
      <h3 className="text-3xl font-medium text-gray-700">Reports</h3>
      <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <DashboardCard title="Today's Sales" value={formatCurrency(todayData.totalSales)} colorClass="bg-blue-200 text-blue-600" icon={<svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V7a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2z"></path></svg>} />
        <DashboardCard title="This Week's Sales" value={formatCurrency(weekData.totalSales)} colorClass="bg-green-200 text-green-600" icon={<svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V7a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2z"></path></svg>} />
        <DashboardCard title="This Month's Sales" value={formatCurrency(monthData.totalSales)} colorClass="bg-indigo-200 text-indigo-600" icon={<svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V7a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2z"></path></svg>} />
        <DashboardCard title="All-Time Sales" value={formatCurrency(allTimeData.totalSales)} colorClass="bg-yellow-200 text-yellow-600" icon={<svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V7a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2z"></path></svg>} />
      </div>

      {/* Daily Report Section */}
      <div className="mt-8">
        <h3 className="text-2xl font-medium text-gray-700">Daily Report</h3>
        <div className="mt-2 flex items-end space-x-4">
            <div>
                <label htmlFor="report-date" className="block text-sm font-medium text-gray-700">Select Date</label>
                <input
                    type="date"
                    id="report-date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                />
            </div>
            {selectedDateData.salesCount > 0 && (
                <button
                    onClick={handleDownloadDailyPdf}
                    className="flex items-center px-4 py-2 bg-secondary text-white rounded-md hover:bg-accent focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-secondary h-fit"
                >
                    <DownloadIcon />
                    <span className="ml-2 hidden sm:inline">Download PDF</span>
                </button>
            )}
        </div>
        <div className="mt-4 p-6 bg-white rounded-lg shadow-md">
            {selectedDateData.salesCount > 0 ? (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center border-b pb-4 mb-4">
                        <div>
                            <p className="text-sm text-gray-500 uppercase font-semibold">Total Sales</p>
                            <p className="text-2xl font-bold text-gray-800">{formatCurrency(selectedDateData.totalSales)}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-500 uppercase font-semibold">Total Profit</p>
                            <p className={`text-2xl font-bold ${selectedDateData.totalProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(selectedDateData.totalProfit)}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-500 uppercase font-semibold">Transactions</p>
                            <p className="text-2xl font-bold text-gray-800">{selectedDateData.salesCount}</p>
                        </div>
                    </div>
                    <h4 className="text-lg font-medium text-gray-800 mb-2">Transactions on {new Date(selectedDate + 'T00:00:00').toLocaleDateString()}</h4>
                    <div className="flex flex-col">
                        <div className="-my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
                            <div className="py-2 align-middle inline-block min-w-full sm:px-6 lg:px-8">
                                <div className="shadow overflow-hidden border-b border-gray-200 sm:rounded-lg">
                                    <table className="min-w-full divide-y divide-gray-200">
                                        <thead className="bg-gray-50">
                                            <tr>
                                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time</th>
                                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer</th>
                                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Medicine</th>
                                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Qty</th>
                                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Payment</th>
                                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Profit</th>
                                            </tr>
                                        </thead>
                                        <tbody className="bg-white divide-y divide-gray-200">
                                            {selectedDateData.salesForDate.map(sale => (
                                                <tr key={sale.id}>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{new Date(sale.date).toLocaleTimeString()}</td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{sale.customerName || 'Walk-in'}</td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{sale.medicineName}</td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{sale.quantity}</td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                                                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${sale.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'}`}>
                                                            {sale.paymentMethod.toUpperCase()}{sale.status === 'pending' && ' (P)'}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800 font-medium">{formatCurrency(sale.totalPrice)}</td>
                                                    <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${sale.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(sale.profit)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            ) : (
                <p className="text-center text-gray-500 py-8">No sales recorded on {new Date(selectedDate + 'T00:00:00').toLocaleDateString()}.</p>
            )}
        </div>
      </div>

       <div className="mt-8 bg-white p-6 rounded-lg shadow-md">
            <h4 className="text-xl font-semibold text-gray-700">Overall Sales and Profit Trend</h4>
            <div className="mt-4" style={{width: '100%', height: 400}}>
                <ResponsiveContainer>
                    <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip formatter={(value: number, name: string) => [formatCurrency(value), name.charAt(0).toUpperCase() + name.slice(1)]} />
                        <Legend />
                        <Line type="monotone" dataKey="sales" stroke="#42A5F5" strokeWidth={2} />
                        <Line type="monotone" dataKey="profit" stroke="#2E7D32" strokeWidth={2} />
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </div>

      <div className="flex flex-col mt-8">
        <h3 className="text-2xl font-medium text-gray-700">Profit/Loss Summary</h3>
        <div className="-my-2 overflow-x-auto sm:-mx-6 lg:-mx-8 mt-4">
          <div className="py-2 align-middle inline-block min-w-full sm:px-6 lg:px-8">
            <div className="shadow overflow-hidden border-b border-gray-200 sm:rounded-lg">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Period</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Sales</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cost of Goods Sold</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Gross Profit</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Profit Margin</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                 {[
                    { label: 'Today', data: todayData },
                    { label: 'Last 7 Days', data: weekData },
                    { label: 'Last 30 Days', data: monthData },
                    { label: 'All Time', data: allTimeData, isBold: true },
                 ].map(({ label, data, isBold }) => (
                    <tr key={label} className={isBold ? "bg-gray-50 font-semibold" : ""}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{label}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{formatCurrency(data.totalSales)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{formatCurrency(data.totalCost)}</td>
                      <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${data.totalProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(data.totalProfit)}</td>
                      <td className={`px-6 py-4 whitespace-nowrap text-sm ${getProfitMarginColor(data.totalProfit, data.totalSales)}`}>
                        {calculateProfitMargin(data.totalProfit, data.totalSales)}
                      </td>
                    </tr>
                 ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reports;
