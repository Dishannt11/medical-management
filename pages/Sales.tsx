
import React, { useState } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useData } from '../context/DataContext';
import { ActionType, Sale } from '../types';
import { DownloadIcon, XIcon } from '../components/icons';
import SearchableSelect from '../components/SearchableSelect';

// Modal component for selecting final payment method
interface PaymentMethodModalProps {
  sale: Sale;
  onClose: () => void;
  onConfirm: (method: 'cash' | 'upi') => void;
}

const PaymentMethodModal: React.FC<PaymentMethodModalProps> = ({ sale, onClose, onConfirm }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center">
      <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-sm relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-gray-800">
          <XIcon />
        </button>
        <h2 className="text-2xl font-bold mb-2 text-gray-800">Complete Payment</h2>
        <p className="text-gray-600 mb-4">
          For <span className="font-semibold">{sale.customerName}</span>'s sale of ₹{sale.totalPrice.toFixed(2)}.
        </p>
        <p className="text-sm font-medium text-gray-700 mb-3">Select final payment method:</p>
        <div className="flex justify-around mt-4 space-x-4">
          <button
            onClick={() => onConfirm('cash')}
            className="w-full py-2 px-4 bg-success text-white font-semibold rounded-lg shadow-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-400 focus:ring-opacity-75"
          >
            Cash
          </button>
          <button
            onClick={() => onConfirm('upi')}
            className="w-full py-2 px-4 bg-accent text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-opacity-75"
          >
            UPI
          </button>
        </div>
      </div>
    </div>
  );
};


const Sales: React.FC = () => {
  const { state, dispatch } = useData();
  const { medicines, sales, settings } = state;
  const [selectedMedicine, setSelectedMedicine] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'upi' | 'pending'>('cash');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [error, setError] = useState('');
  const [saleToPay, setSaleToPay] = useState<Sale | null>(null);

  const handleSale = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMedicine) {
        setError('Please select a medicine.');
        return;
    }
    
    const medicine = medicines.find(m => m.id === selectedMedicine);
    if (medicine && medicine.stock < quantity) {
        setError(`Not enough stock. Only ${medicine.stock} available.`);
        return;
    }
    
    if (quantity <= 0) {
        setError('Quantity must be greater than zero.');
        return;
    }

    if (paymentMethod === 'pending' && !customerName.trim()) {
      setError('Customer name is required for pending payments.');
      return;
    }

    dispatch({ 
      type: ActionType.RECORD_SALE, 
      payload: { 
        medicineId: selectedMedicine, 
        quantity,
        paymentMethod,
        customerName: customerName || 'Walk-in customer',
        customerPhone,
      } 
    });
    
    // Reset form
    setSelectedMedicine('');
    setQuantity(1);
    setPaymentMethod('cash');
    setCustomerName('');
    setCustomerPhone('');
    setError('');
  };

  const handleConfirmPayment = (finalPaymentMethod: 'cash' | 'upi') => {
    if (saleToPay) {
      dispatch({
        type: ActionType.UPDATE_SALE_STATUS,
        payload: {
          saleId: saleToPay.id,
          paymentMethod: finalPaymentMethod,
        },
      });
    }
    setSaleToPay(null); // Close modal
  };

  const handleDownloadPdf = () => {
    const doc = new jsPDF();
    
    const completedSalesData = sales.filter(s => s.status === 'completed');
    const pendingSalesData = sales.filter(s => s.status === 'pending');

    doc.setFontSize(18);
    doc.text(`${settings.medicalName} - Sales Report`, 14, 22);
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 30);
    
    let startY = 40;

    if (completedSalesData.length > 0) {
        doc.setFontSize(14);
        doc.text('Completed Sales', 14, startY);
        startY += 8;
        autoTable(doc, {
            startY,
            head: [['Date', 'Customer', 'Medicine', 'Qty', 'Payment', 'Total', 'Profit']],
            body: completedSalesData.map(s => [
                new Date(s.date).toLocaleDateString(),
                s.customerName || 'Walk-in',
                s.medicineName,
                s.quantity,
                s.paymentMethod.toUpperCase(),
                `₹${s.totalPrice.toFixed(2)}`,
                `₹${s.profit.toFixed(2)}`
            ]),
            theme: 'striped',
            headStyles: { fillColor: '#0D47A1' },
        });
        startY = (doc as any).lastAutoTable.finalY + 15;
    }

    if (pendingSalesData.length > 0) {
        doc.setFontSize(14);
        doc.text('Pending Payments', 14, startY);
        startY += 8;
        autoTable(doc, {
            startY,
            head: [['Date', 'Customer', 'Medicine', 'Total']],
            body: pendingSalesData.map(s => [
                new Date(s.date).toLocaleDateString(),
                `${s.customerName}${s.customerPhone ? ` (${s.customerPhone})` : ''}`,
                `${s.medicineName} (x${s.quantity})`,
                `₹${s.totalPrice.toFixed(2)}`
            ]),
            theme: 'striped',
            headStyles: { fillColor: '#FF8F00' },
        });
    }

    const finalY = (doc as any).lastAutoTable.finalY || startY;
    const totalSales = sales.reduce((sum, s) => sum + s.totalPrice, 0);
    const totalProfit = sales.reduce((sum, s) => sum + s.profit, 0);

    doc.setFontSize(12);
    doc.text('Summary', 14, finalY + 15);
    doc.setFontSize(10);
    doc.text(`Total Sales: ₹${totalSales.toFixed(2)}`, 14, finalY + 22);
    doc.text(`Total Profit: ₹${totalProfit.toFixed(2)}`, 14, finalY + 28);

    const dateStr = new Date().toISOString().split('T')[0];
    doc.save(`sales-report-${dateStr}.pdf`);
  };

  const currentMedicine = medicines.find(m => m.id === selectedMedicine);
  const totalPrice = currentMedicine ? (currentMedicine.sellingPrice * quantity).toFixed(2) : '0.00';

  const pendingSales = sales.filter(s => s.status === 'pending');
  const completedSales = sales.filter(s => s.status === 'completed');
  
  const medicineOptions = medicines
    .filter(m => m.stock > 0)
    .map(med => ({
        value: med.id,
        label: `${med.name} (Stock: ${med.stock})`
    }));

  return (
    <div>
      {saleToPay && (
        <PaymentMethodModal
          sale={saleToPay}
          onClose={() => setSaleToPay(null)}
          onConfirm={handleConfirmPayment}
        />
      )}
      <div className="flex justify-between items-center">
        <h3 className="text-3xl font-medium text-gray-700">Sales</h3>
        <button
          onClick={handleDownloadPdf}
          className="flex items-center px-4 py-2 bg-secondary text-white rounded-md hover:bg-accent focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-secondary"
        >
          <DownloadIcon />
          <span className="ml-2">Download PDF</span>
        </button>
      </div>

      <div className="mt-4">
        <h4 className="text-xl font-medium text-gray-600">Record a Sale</h4>
        <div className="mt-4 p-6 bg-white rounded-lg shadow-md">
          <form onSubmit={handleSale}>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="md:col-span-3">
                <label htmlFor="medicine" className="text-sm font-medium text-gray-700 block">Medicine</label>
                <SearchableSelect
                  options={medicineOptions}
                  value={selectedMedicine}
                  onChange={setSelectedMedicine}
                  placeholder="Type to search for a medicine..."
                />
              </div>
              <div>
                <label htmlFor="quantity" className="text-sm font-medium text-gray-700 block">Quantity</label>
                <input
                  type="number"
                  id="quantity"
                  value={quantity}
                  onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                  min="1"
                  max={currentMedicine?.stock || 1}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="customerName" className="text-sm font-medium text-gray-700 block">Customer Name (Optional)</label>
                <input type="text" id="customerName" placeholder="Walk-in customer" value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary" />
              </div>
              <div className="md:col-span-2">
                <label htmlFor="customerPhone" className="text-sm font-medium text-gray-700 block">Customer Phone (Optional)</label>
                <input type="tel" id="customerPhone" placeholder="Enter customer's phone" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary" />
              </div>

              <div className="md:col-span-4">
                  <label className="text-sm font-medium text-gray-700 block mb-2">Payment Method</label>
                  <div className="flex items-center space-x-6">
                      <label className="flex items-center cursor-pointer">
                          <input type="radio" name="paymentMethod" value="cash" checked={paymentMethod === 'cash'} onChange={() => setPaymentMethod('cash')} className="form-radio h-4 w-4 text-primary focus:ring-primary"/>
                          <span className="ml-2 text-sm text-gray-700">Cash</span>
                      </label>
                      <label className="flex items-center cursor-pointer">
                          <input type="radio" name="paymentMethod" value="upi" checked={paymentMethod === 'upi'} onChange={() => setPaymentMethod('upi')} className="form-radio h-4 w-4 text-primary focus:ring-primary"/>
                          <span className="ml-2 text-sm text-gray-700">UPI</span>
                      </label>
                      <label className="flex items-center cursor-pointer">
                          <input type="radio" name="paymentMethod" value="pending" checked={paymentMethod === 'pending'} onChange={() => setPaymentMethod('pending')} className="form-radio h-4 w-4 text-primary focus:ring-primary"/>
                          <span className="ml-2 text-sm text-gray-700">Pending</span>
                      </label>
                  </div>
              </div>
            </div>

            <div className="flex justify-between items-center mt-6">
                {currentMedicine && <p className="text-gray-600 text-lg font-semibold">Total: ₹{totalPrice}</p>}
                <button type="submit" className="ml-auto justify-center py-2 px-6 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
                    Record Sale
                </button>
            </div>
            {error && <p className="text-red-500 text-sm mt-2 text-right">{error}</p>}
          </form>
        </div>
      </div>
      
      {pendingSales.length > 0 && (
        <>
        <h3 className="text-2xl font-medium text-gray-700 mt-12">Pending Payments</h3>
        <div className="flex flex-col mt-6">
          <div className="-my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
            <div className="py-2 align-middle inline-block min-w-full sm:px-6 lg:px-8">
              <div className="shadow overflow-hidden border-b border-gray-200 sm:rounded-lg">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer Name</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Medicine</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Price</th>
                      <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Paid</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {pendingSales.map((sale) => (
                      <tr key={sale.id} className="hover:bg-yellow-50">
                        <td className="px-6 py-4 whitespace-nowrap"><div className="text-sm text-gray-900">{new Date(sale.date).toLocaleString()}</div></td>
                        <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-gray-900">{sale.customerName}</div>
                            {sale.customerPhone && <div className="text-xs text-gray-500">{sale.customerPhone}</div>}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap"><div className="text-sm font-medium text-gray-900">{sale.medicineName} (x{sale.quantity})</div></td>
                        <td className="px-6 py-4 whitespace-nowrap"><div className="text-sm text-gray-900 font-semibold">₹{sale.totalPrice.toFixed(2)}</div></td>
                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          <input
                            type="checkbox"
                            className="h-5 w-5 text-primary rounded border-gray-300 focus:ring-primary cursor-pointer accent-primary"
                            checked={saleToPay?.id === sale.id}
                            onChange={() => setSaleToPay(sale)}
                            aria-label={`Mark sale from ${sale.customerName} as paid`}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
        </>
      )}

      <h3 className="text-2xl font-medium text-gray-700 mt-12">Recent Completed Sales</h3>
      <div className="flex flex-col mt-6">
        <div className="-my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
          <div className="py-2 align-middle inline-block min-w-full sm:px-6 lg:px-8">
            <div className="shadow overflow-hidden border-b border-gray-200 sm:rounded-lg">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Medicine Name</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Payment</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Price</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Profit</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {completedSales.slice(0, 20).map((sale) => ( // Show last 20 completed sales
                    <tr key={sale.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap"><div className="text-sm text-gray-900">{new Date(sale.date).toLocaleString()}</div></td>
                      <td className="px-6 py-4 whitespace-nowrap"><div className="text-sm font-medium text-gray-900">{sale.medicineName}</div></td>
                       <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{sale.customerName || 'Walk-in'}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap"><div className="text-sm text-gray-500">{sale.quantity}</div></td>
                      <td className="px-6 py-4 whitespace-nowrap"><span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">{sale.paymentMethod.toUpperCase()}</span></td>
                      <td className="px-6 py-4 whitespace-nowrap"><div className="text-sm text-gray-900">₹{sale.totalPrice.toFixed(2)}</div></td>
                      <td className="px-6 py-4 whitespace-nowrap"><div className="text-sm text-green-600 font-semibold">₹{sale.profit.toFixed(2)}</div></td>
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

export default Sales;
