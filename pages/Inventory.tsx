
import React, { useState, useMemo } from 'react';
import { useData } from '../context/DataContext';
import { ActionType, Medicine } from '../types';
import { LOW_STOCK_THRESHOLD, EXPIRATION_WARNING_DAYS } from '../constants';
import { PlusIcon } from '../components/icons';
import MedicineFormModal from '../components/MedicineFormModal';

const Inventory: React.FC = () => {
  const { state, dispatch } = useData();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState<Medicine | undefined>(undefined);

  const filteredMedicines = useMemo(() => 
    state.medicines.filter(med =>
      med.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      med.manufacturer.toLowerCase().includes(searchTerm.toLowerCase())
    ), [state.medicines, searchTerm]);

  const handleAddClick = () => {
    setEditingMedicine(undefined);
    setIsModalOpen(true);
  };

  const handleEditClick = (medicine: Medicine) => {
    setEditingMedicine(medicine);
    setIsModalOpen(true);
  };

  const handleDeleteClick = (id: string) => {
    if (window.confirm('Are you sure you want to delete this medicine?')) {
      dispatch({ type: ActionType.DELETE_MEDICINE, payload: id });
    }
  };
  
  const getStatus = (medicine: Medicine) => {
    const today = new Date();
    today.setHours(0,0,0,0);
    const expiryDate = new Date(medicine.expiryDate);
    
    if (expiryDate < today) {
        return <span className="px-2 py-1 text-xs font-semibold leading-tight text-red-700 bg-red-100 rounded-full">Expired</span>;
    }
    
    const warningDate = new Date();
    warningDate.setDate(today.getDate() + EXPIRATION_WARNING_DAYS);
    
    if (expiryDate <= warningDate) {
        return <span className="px-2 py-1 text-xs font-semibold leading-tight text-yellow-700 bg-yellow-100 rounded-full">Expires Soon</span>;
    }

    if (medicine.stock <= LOW_STOCK_THRESHOLD) {
      return <span className="px-2 py-1 text-xs font-semibold leading-tight text-orange-700 bg-orange-100 rounded-full">Low Stock</span>;
    }

    return <span className="px-2 py-1 text-xs font-semibold leading-tight text-green-700 bg-green-100 rounded-full">In Stock</span>;
  };

  return (
    <div>
      <div className="flex justify-between items-center">
        <h3 className="text-3xl font-medium text-gray-700">Inventory</h3>
        <button
          onClick={handleAddClick}
          className="flex items-center px-4 py-2 bg-primary text-white rounded-md hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
        >
          <PlusIcon />
          <span className="ml-2">Add Medicine</span>
        </button>
      </div>
      <div className="mt-4">
        <input
          type="text"
          placeholder="Search by name or manufacturer..."
          className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      <div className="flex flex-col mt-6">
        <div className="-my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
          <div className="py-2 align-middle inline-block min-w-full sm:px-6 lg:px-8">
            <div className="shadow overflow-hidden border-b border-gray-200 sm:rounded-lg">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Manufacturer</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Expiry Date</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredMedicines.map((med) => (
                    <tr key={med.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap"><div className="text-sm font-medium text-gray-900">{med.name}</div></td>
                      <td className="px-6 py-4 whitespace-nowrap"><div className="text-sm text-gray-500">{med.manufacturer}</div></td>
                      <td className="px-6 py-4 whitespace-nowrap"><div className="text-sm text-gray-900">{med.stock}</div></td>
                      <td className="px-6 py-4 whitespace-nowrap"><div className="text-sm text-gray-500">{med.expiryDate}</div></td>
                      <td className="px-6 py-4 whitespace-nowrap">{getStatus(med)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button onClick={() => handleEditClick(med)} className="text-indigo-600 hover:text-indigo-900">Edit</button>
                        <button onClick={() => handleDeleteClick(med.id)} className="ml-4 text-red-600 hover:text-red-900">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
      {isModalOpen && <MedicineFormModal medicine={editingMedicine} onClose={() => setIsModalOpen(false)} />}
    </div>
  );
};

export default Inventory;
