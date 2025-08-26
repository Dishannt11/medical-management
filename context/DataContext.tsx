import React, { createContext, useReducer, useContext, ReactNode, useEffect } from 'react';
import { AppState, Action, ActionType, Medicine, Sale, Settings } from '../types';

const APP_DATA_STORAGE_KEY = 'medisync-data';

const defaultSettings: Settings = { medicalName: 'MediSync', medicalLogo: '' };

// Function to get initial state from localStorage
const getInitialState = (): AppState => {
  try {
    const storedData = localStorage.getItem(APP_DATA_STORAGE_KEY);
    if (storedData) {
      const parsedData = JSON.parse(storedData);
      // Basic validation to ensure structure matches
      if (parsedData.medicines && parsedData.sales) {
        // Migration for older data that doesn't have status/paymentMethod
        const migratedSales = parsedData.sales.map((sale: any) => ({
          ...sale,
          status: sale.status || 'completed',
          paymentMethod: sale.paymentMethod || 'cash',
        }));
        return { 
            ...parsedData, 
            sales: migratedSales,
            settings: parsedData.settings || defaultSettings
        };
      }
    }
  } catch (error) {
    console.error("Failed to parse data from localStorage", error);
    localStorage.removeItem(APP_DATA_STORAGE_KEY);
  }
  // Return empty state if nothing in storage or data is corrupt
  return {
    medicines: [],
    sales: [],
    settings: defaultSettings,
  };
};

const DataContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<Action>;
} | undefined>(undefined);

const dataReducer = (state: AppState, action: Action): AppState => {
  switch (action.type) {
    case ActionType.ADD_MEDICINE:
      return {
        ...state,
        medicines: [...state.medicines, action.payload],
      };
    case ActionType.UPDATE_MEDICINE:
      return {
        ...state,
        medicines: state.medicines.map((med) =>
          med.id === action.payload.id ? action.payload : med
        ),
      };
    case ActionType.DELETE_MEDICINE:
      return {
        ...state,
        medicines: state.medicines.filter((med) => med.id !== action.payload),
      };
    case ActionType.RECORD_SALE: {
      const { medicineId, quantity, paymentMethod, customerName, customerPhone } = action.payload;
      const medicine = state.medicines.find((m) => m.id === medicineId);

      if (!medicine || medicine.stock < quantity) {
        console.error("Not enough stock or medicine not found");
        return state;
      }

      const updatedMedicines = state.medicines.map((m) =>
        m.id === medicineId ? { ...m, stock: m.stock - quantity } : m
      );

      const newSale: Sale = {
        id: `sale_${new Date().getTime()}`,
        medicineId,
        medicineName: medicine.name,
        quantity,
        totalPrice: medicine.sellingPrice * quantity,
        totalCost: medicine.costPrice * quantity,
        profit: (medicine.sellingPrice - medicine.costPrice) * quantity,
        date: new Date().toISOString(),
        paymentMethod,
        status: paymentMethod === 'pending' ? 'pending' : 'completed',
        customerName: customerName || undefined,
        customerPhone: customerPhone || undefined,
      };

      return {
        ...state,
        medicines: updatedMedicines,
        sales: [newSale, ...state.sales],
      };
    }
    case ActionType.UPDATE_SALE_STATUS: {
      const { saleId, paymentMethod } = action.payload;
      const updatedSales = state.sales.map((sale) => {
        if (sale.id === saleId) {
          return {
            ...sale,
            status: 'completed' as const,
            paymentMethod: paymentMethod,
          };
        }
        return sale;
      });
      return { ...state, sales: updatedSales };
    }
    case ActionType.UPDATE_SETTINGS:
        return {
            ...state,
            settings: {
                ...state.settings,
                ...action.payload,
            },
        };
    default:
      return state;
  }
};

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(dataReducer, getInitialState());

  // Persist state to localStorage on any change
  useEffect(() => {
    try {
      localStorage.setItem(APP_DATA_STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.error("Failed to save data to localStorage", error);
    }
  }, [state]);

  return (
    <DataContext.Provider value={{ state, dispatch }}>
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};