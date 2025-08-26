
import React, { useState, useEffect } from 'react';
import { useData } from '../context/DataContext';
import { Medicine, ActionType } from '../types';
import { XIcon } from './icons';

interface MedicineFormModalProps {
  medicine?: Medicine;
  onClose: () => void;
}

const MedicineFormModal: React.FC<MedicineFormModalProps> = ({ medicine, onClose }) => {
  const { dispatch } = useData();
  const [formData, setFormData] = useState({
    id: medicine?.id || `med_${new Date().getTime()}`,
    name: medicine?.name || '',
    manufacturer: medicine?.manufacturer || '',
    stock: medicine?.stock || 0,
    costPrice: medicine?.costPrice || 0,
    sellingPrice: medicine?.sellingPrice || 0,
    expiryDate: medicine?.expiryDate || '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseFloat(value) || 0 : value,
    }));
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (medicine) {
      dispatch({ type: ActionType.UPDATE_MEDICINE, payload: formData as Medicine });
    } else {
      dispatch({ type: ActionType.ADD_MEDICINE, payload: formData as Medicine });
    }
    onClose();
  };

  // Close modal on escape key press
  useEffect(() => {
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('keydown', handleEsc);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center">
      <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-md relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-gray-800">
          <XIcon />
        </button>
        <h2 className="text-2xl font-bold mb-6 text-gray-800">{medicine ? 'Edit Medicine' : 'Add New Medicine'}</h2>
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700">Name</label>
              <input type="text" name="name" value={formData.name} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary" required />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700">Manufacturer</label>
              <input type="text" name="manufacturer" value={formData.manufacturer} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Stock</label>
              <input type="number" name="stock" value={formData.stock} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary" required min="0" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Expiry Date</label>
              <input type="date" name="expiryDate" value={formData.expiryDate} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Cost Price</label>
              <input type="number" name="costPrice" value={formData.costPrice} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary" required min="0" step="0.01" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Selling Price</label>
              <input type="number" name="sellingPrice" value={formData.sellingPrice} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary" required min="0" step="0.01" />
            </div>
          </div>
          <div className="mt-8 flex justify-end">
            <button type="button" onClick={onClose} className="bg-gray-200 text-gray-700 px-4 py-2 rounded-md mr-2 hover:bg-gray-300">Cancel</button>
            <button type="submit" className="bg-primary text-white px-4 py-2 rounded-md hover:bg-primary-dark">{medicine ? 'Update' : 'Add'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default MedicineFormModal;
