export interface Medicine {
  id: string;
  name: string;
  manufacturer: string;
  stock: number;
  costPrice: number;
  sellingPrice: number;
  expiryDate: string; // YYYY-MM-DD
}

export interface Sale {
  id: string;
  medicineId: string;
  medicineName: string;
  quantity: number;
  totalPrice: number;
  totalCost: number;
  profit: number;
  date: string; // ISO string
  paymentMethod: 'cash' | 'upi' | 'pending';
  status: 'completed' | 'pending';
  customerName?: string;
  customerPhone?: string;
}

export interface Settings {
  medicalName: string;
  medicalLogo: string; // base64 data URI
}

export interface User {
  id:string;
  username: string;
  role: 'admin' | 'worker';
}

export enum ActionType {
  ADD_MEDICINE = 'ADD_MEDICINE',
  UPDATE_MEDICINE = 'UPDATE_MEDICINE',
  DELETE_MEDICINE = 'DELETE_MEDICINE',
  RECORD_SALE = 'RECORD_SALE',
  UPDATE_SALE_STATUS = 'UPDATE_SALE_STATUS',
  UPDATE_SETTINGS = 'UPDATE_SETTINGS',
}

export type Action =
  | { type: ActionType.ADD_MEDICINE; payload: Medicine }
  | { type: ActionType.UPDATE_MEDICINE; payload: Medicine }
  | { type: ActionType.DELETE_MEDICINE; payload: string } // payload is medicine id
  | { 
      type: ActionType.RECORD_SALE; 
      payload: { 
        medicineId: string; 
        quantity: number;
        paymentMethod: 'cash' | 'upi' | 'pending';
        customerName?: string;
        customerPhone?: string;
      } 
    }
  | { 
      type: ActionType.UPDATE_SALE_STATUS; 
      payload: { 
        saleId: string;
        paymentMethod: 'cash' | 'upi';
      } 
    }
  | { type: ActionType.UPDATE_SETTINGS; payload: Partial<Settings> };

export interface AppState {
  medicines: Medicine[];
  sales: Sale[];
  settings: Settings;
}

// Auth Types
export enum AuthActionType {
  LOGIN_SUCCESS = 'LOGIN_SUCCESS',
  LOGIN_FAILURE = 'LOGIN_FAILURE',
  LOGOUT = 'LOGOUT',
  SWITCH_ROLE = 'SWITCH_ROLE'
}

export interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  error: string | null;
  viewingAsRole: 'admin' | 'worker' | null;
}

export type AuthAction =
  | { type: AuthActionType.LOGIN_SUCCESS; payload: User }
  | { type: AuthActionType.LOGIN_FAILURE; payload: string }
  | { type: AuthActionType.LOGOUT }
  | { type: AuthActionType.SWITCH_ROLE; payload: 'admin' | 'worker' };