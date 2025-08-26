import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Navigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserIcon, LockIcon, MovieIcon, AlertTriangleIcon, MedicalLogo } from '../components/icons';

const AuthPage: React.FC = () => {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [securityAnswer, setSecurityAnswer] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [branding, setBranding] = useState({ name: 'MediSync', logo: '' });
  const { login, signUp, authState } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const role = location.state?.role as 'admin' | 'worker' | undefined;

  useEffect(() => {
    try {
        const storedData = localStorage.getItem('medisync-data');
        if (storedData) {
            const parsedData = JSON.parse(storedData);
            if (parsedData.settings && (parsedData.settings.medicalName || parsedData.settings.medicalLogo)) {
                setBranding({
                    name: parsedData.settings.medicalName || 'MediSync',
                    logo: parsedData.settings.medicalLogo || ''
                });
            }
        }
    } catch (error) {
        console.error("Failed to load branding from localStorage", error);
    }
  }, []);

  if (!role) {
    return <Navigate to="/welcome" replace />;
  }
  
  const from = location.state?.from?.pathname || (role === 'admin' ? '/dashboard' : '/inventory');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      if (isLoginMode) {
        await login(username, password);
      } else {
        await signUp(username, password, role, securityAnswer);
      }
    } catch (error) {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (authState.isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [authState.isAuthenticated, navigate, from]);
  
  const toggleMode = () => {
      setIsLoginMode(prev => !prev);
      setSecurityAnswer('');
  }
  
  const modeText = isLoginMode ? 'Login' : 'Create Account';
  const roleText = role.charAt(0).toUpperCase() + role.slice(1);

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <div className="flex w-full max-w-4xl mx-auto bg-white rounded-xl shadow-2xl overflow-hidden">
        {/* Branding Section */}
        <div className="hidden md:flex flex-col justify-center items-center w-1/2 bg-gradient-to-br from-primary to-accent text-white p-12">
            {branding.logo ? (
                <img src={branding.logo} alt="Medical Logo" className="h-16 w-auto mb-4 rounded-lg object-contain" />
            ) : (
                <MedicalLogo className="h-16 w-auto mb-4" />
            )}
            <h1 className="text-4xl font-bold">{branding.name}</h1>
            <p className="mt-4 text-center text-light">Streamlining Pharmacy Management with Precision and Ease.</p>
        </div>

        {/* Form Section */}
        <div className="w-full md:w-1/2 p-8 md:p-12">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-gray-800">{roleText} {modeText}</h2>
            <p className="text-gray-500 mt-2">
              {isLoginMode ? "Welcome back! Please enter your details." : "Create your account to get started."}
            </p>
          </div>
          <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-4">
              {/* Username Input */}
              <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <UserIcon className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="username" name="username" type="text" autoComplete="username" required
                    className="appearance-none block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-md placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary sm:text-sm transition-shadow"
                    placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} disabled={isLoading}
                  />
              </div>

              {/* Security Answer Input (Sign Up only) */}
              {!isLoginMode && (
                <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <MovieIcon className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                      id="security-answer" name="securityAnswer" type="text" required
                      className="appearance-none block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-md placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary sm:text-sm transition-shadow"
                      placeholder="What is your favorite movie?" value={securityAnswer} onChange={(e) => setSecurityAnswer(e.target.value)} disabled={isLoading}
                    />
                </div>
              )}

              {/* Password Input */}
              <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <LockIcon className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="password-input" name="password" type="password" autoComplete="current-password" required
                    className="appearance-none block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-md placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary sm:text-sm transition-shadow"
                    placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={isLoading}
                  />
              </div>
            </div>

            {isLoginMode && (
              <div className="text-sm text-right">
                  <Link to="/forgot-password" className="font-medium text-primary hover:text-primary-dark transition-colors duration-200">
                      Forgot password?
                  </Link>
              </div>
            )}

            {authState.error && !isLoading && (
              <div className="flex items-start p-3 bg-red-50 border border-red-200 rounded-md">
                <AlertTriangleIcon className="h-5 w-5 text-danger mr-2" />
                <p className="text-sm text-danger">{authState.error}</p>
              </div>
            )}

            <div>
              <button
                type="submit"
                className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-primary hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:bg-gray-400 transition-all duration-300 ease-in-out transform hover:scale-105"
                disabled={isLoading}
              >
                {isLoading ? 'Processing...' : modeText}
              </button>
            </div>
            <div className="text-sm text-center">
                <button type="button" onClick={toggleMode} className="font-medium text-primary hover:text-primary-dark disabled:text-gray-500 transition-colors duration-200" disabled={isLoading}>
                    {isLoginMode ? "Don't have an account? Sign Up" : "Already have an account? Login"}
                </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;