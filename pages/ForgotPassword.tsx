import React from 'react';
import { Link } from 'react-router-dom';
import * as api from '../backend/api';

const ForgotPassword = () => {
  type Step = 'enter_username' | 'answer_question' | 'reset_password' | 'success';
  const [step, setStep] = React.useState<Step>('enter_username');
  
  const [username, setUsername] = React.useState('');
  const [securityAnswer, setSecurityAnswer] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');

  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  
  const handleUsernameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    // To prevent user enumeration, we don't validate the username here.
    // We proceed directly to the next step and validate both username and answer together.
    await new Promise(resolve => setTimeout(resolve, 300)); // Simulate network latency
    setStep('answer_question');
    setIsLoading(false);
  };

  const handleAnswerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    try {
        await api.verifySecurityAnswer(username, securityAnswer);
        setStep('reset_password');
    } catch (err: any) {
        // API provides a generic error for privacy, which we display here.
        setError(err.message);
    } finally {
        setIsLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
        setError('Passwords do not match.');
        return;
    }
    if (newPassword.length < 6) {
        setError('Password must be at least 6 characters long.');
        return;
    }
    setIsLoading(true);
    setError('');
    try {
        await api.resetPassword(username, newPassword);
        setStep('success');
    } catch (err: any) {
        setError(err.message || 'Failed to reset password. Please try again.');
    } finally {
        setIsLoading(false);
    }
  };

  const renderStep = () => {
    switch(step) {
        case 'enter_username':
            return (
                <form className="mt-8 space-y-6" onSubmit={handleUsernameSubmit}>
                    <p className="text-sm text-gray-600 text-center">Please enter your username to begin password recovery.</p>
                    <div className="rounded-md shadow-sm -space-y-px">
                        <div>
                        <label htmlFor="username" className="sr-only">Username</label>
                        <input
                            id="username" name="username" type="text" autoComplete="username" required
                            className="appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                            placeholder="Username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                        />
                        </div>
                    </div>
                    <div>
                        <button type="submit" disabled={isLoading} className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-primary hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:bg-gray-400">
                            {isLoading ? 'Processing...' : 'Continue'}
                        </button>
                    </div>
                </form>
            );
        case 'answer_question':
             return (
                <form className="mt-8 space-y-6" onSubmit={handleAnswerSubmit}>
                    <p className="text-sm text-gray-600 text-center">For user <span className="font-bold">{username}</span>, please answer your security question.</p>
                     <div className="rounded-md shadow-sm -space-y-px">
                        <div>
                        <label htmlFor="security-answer" className="sr-only">Favorite Movie</label>
                        <input
                            id="security-answer" name="securityAnswer" type="text" required
                            className="appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                            placeholder="What is your favorite movie?"
                            value={securityAnswer}
                            onChange={(e) => setSecurityAnswer(e.target.value)}
                        />
                        </div>
                    </div>
                    <div>
                        <button type="submit" disabled={isLoading} className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-primary hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:bg-gray-400">
                           {isLoading ? 'Verifying...' : 'Verify Answer'}
                        </button>
                    </div>
                </form>
            );
        case 'reset_password':
            return (
                 <form className="mt-8 space-y-6" onSubmit={handlePasswordReset}>
                    <p className="text-sm text-gray-600 text-center">Verification successful! Please enter a new password for <span className="font-bold">{username}</span>.</p>
                     <div className="rounded-md shadow-sm -space-y-px">
                        <div>
                            <label htmlFor="new-password" className="sr-only">New Password</label>
                            <input id="new-password" name="newPassword" type="password" required
                                className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                                placeholder="New Password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                        </div>
                         <div>
                            <label htmlFor="confirm-password" className="sr-only">Confirm New Password</label>
                            <input id="confirm-password" name="confirmPassword" type="password" required
                                className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                                placeholder="Confirm New Password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                        </div>
                    </div>
                    <div>
                        <button type="submit" disabled={isLoading} className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-primary hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:bg-gray-400">
                           {isLoading ? 'Saving...' : 'Reset Password'}
                        </button>
                    </div>
                </form>
            );
        case 'success':
            return (
                <div className="text-center mt-8 space-y-4">
                    <svg className="mx-auto h-12 w-12 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <h3 className="text-lg leading-6 font-medium text-gray-900">Password Reset Successfully!</h3>
                    <p className="text-sm text-gray-500">You can now log in with your new password.</p>
                    <div>
                         <Link to="/auth" className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
                            Go to Login
                        </Link>
                    </div>
                </div>
            );
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-lg shadow-md">
            <div className="text-center">
                <h1 className="text-3xl font-bold text-primary">MediSync</h1>
                <h2 className="mt-2 text-xl text-gray-700">Password Recovery</h2>
            </div>
            {error && <p className="text-sm text-center text-red-600 bg-red-100 p-3 rounded-md">{error}</p>}
            {renderStep()}
            {step !== 'success' && (
                 <div className="text-sm text-center mt-4">
                    <Link to="/welcome" className="font-medium text-primary hover:text-primary-dark">
                        Back to Welcome
                    </Link>
                 </div>
            )}
        </div>
    </div>
  );
}

export default ForgotPassword;