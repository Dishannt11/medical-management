import React, { createContext, useReducer, useContext, ReactNode, useEffect } from 'react';
import { AuthState, AuthAction, AuthActionType, User } from '../types';
import * as api from '../backend/api';

const AUTH_SESSION_STORAGE_KEY = 'medisync-session';

// --- Session Management (sessionStorage) ---
const getInitialState = (): AuthState => {
  try {
    const storedSession = sessionStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (storedSession) {
      const { user, viewingAsRole } = JSON.parse(storedSession);
      return {
        isAuthenticated: true,
        user,
        viewingAsRole,
        error: null,
      };
    }
  } catch (error) {
    console.error("Failed to parse user from sessionStorage", error);
    sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
  }
  return {
    isAuthenticated: false,
    user: null,
    error: null,
    viewingAsRole: null,
  };
};

const AuthContext = createContext<{
  authState: AuthState;
  login: (username: string, password: string) => Promise<void>;
  signUp: (username: string, password: string, role: 'admin' | 'worker', securityAnswer: string) => Promise<void>;
  logout: () => void;
  switchRole: () => void;
} | undefined>(undefined);

const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case AuthActionType.LOGIN_SUCCESS:
      return { 
        ...state, 
        isAuthenticated: true, 
        user: action.payload, 
        error: null,
        viewingAsRole: action.payload.role 
      };
    case AuthActionType.LOGIN_FAILURE:
      return { ...state, isAuthenticated: false, user: null, error: action.payload, viewingAsRole: null };
    case AuthActionType.LOGOUT:
      return { isAuthenticated: false, user: null, error: null, viewingAsRole: null };
    case AuthActionType.SWITCH_ROLE:
       if (state.user?.role !== 'admin') return state;
       return { ...state, viewingAsRole: state.viewingAsRole === 'admin' ? 'worker' : 'admin' };
    default:
      return state;
  }
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [authState, authDispatch] = useReducer(authReducer, getInitialState());

  useEffect(() => {
    try {
      if (authState.isAuthenticated && authState.user) {
        const sessionData = { user: authState.user, viewingAsRole: authState.viewingAsRole };
        sessionStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(sessionData));
      } else {
        sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
      }
    } catch (error) {
      console.error("Failed to update sessionStorage", error);
    }
  }, [authState]);

  const signUp = async (username: string, password: string, role: 'admin' | 'worker', securityAnswer: string) => {
    try {
        const { user } = await api.signUp(username, password, role, securityAnswer);
        authDispatch({ type: AuthActionType.LOGIN_SUCCESS, payload: user });
    } catch (error: any) {
        authDispatch({ type: AuthActionType.LOGIN_FAILURE, payload: error.message });
        throw error; // re-throw to be caught in the component
    }
  };

  const login = async (username: string, password: string) => {
    try {
        const { user } = await api.login(username, password);
        authDispatch({ type: AuthActionType.LOGIN_SUCCESS, payload: user });
    } catch (error: any) {
        authDispatch({ type: AuthActionType.LOGIN_FAILURE, payload: error.message });
        throw error; // re-throw to be caught in the component
    }
  };

  const logout = () => {
    authDispatch({ type: AuthActionType.LOGOUT });
  };
  
  const switchRole = () => {
      authDispatch({ type: AuthActionType.SWITCH_ROLE, payload: authState.viewingAsRole === 'admin' ? 'worker' : 'admin' });
  };

  return (
    <AuthContext.Provider value={{ authState, login, signUp, logout, switchRole }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};