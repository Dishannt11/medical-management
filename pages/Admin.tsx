import React, { useState, useEffect } from 'react';
import { User, ActionType } from '../types';
import * as api from '../backend/api';
import { useData } from '../context/DataContext';

const Admin: React.FC = () => {
  const { state, dispatch } = useData();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [medicalName, setMedicalName] = useState(state.settings.medicalName);
  const [medicalLogo, setMedicalLogo] = useState(state.settings.medicalLogo);
  const [logoPreview, setLogoPreview] = useState(state.settings.medicalLogo);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        const fetchedUsers = await api.getUsers();
        setUsers(fetchedUsers);
        setError(null);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch users');
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, []);

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
        const file = e.target.files[0];
        const reader = new FileReader();
        reader.onloadend = () => {
            const result = reader.result as string;
            setMedicalLogo(result);
            setLogoPreview(result);
        };
        reader.readAsDataURL(file);
    }
  };

  const handleSettingsSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      dispatch({
          type: ActionType.UPDATE_SETTINGS,
          payload: {
              medicalName,
              medicalLogo,
          }
      });
      alert('Settings saved successfully!');
  };

  return (
    <div>
      <h3 className="text-3xl font-medium text-gray-700">Admin Panel</h3>

      {/* Pharmacy Details Section */}
      <div className="mt-8 p-6 bg-white rounded-lg shadow-md">
          <h4 className="text-xl font-semibold text-gray-700">Pharmacy Details</h4>
          <form onSubmit={handleSettingsSubmit} className="mt-4 space-y-6">
              <div>
                  <label htmlFor="medicalName" className="block text-sm font-medium text-gray-700">Pharmacy Name</label>
                  <input
                      type="text"
                      id="medicalName"
                      value={medicalName}
                      onChange={(e) => setMedicalName(e.target.value)}
                      className="mt-1 block w-full max-w-lg border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary"
                      placeholder="e.g., MediSync Pharmacy"
                  />
              </div>

              <div>
                  <label className="block text-sm font-medium text-gray-700">Pharmacy Logo</label>
                  <div className="mt-1 flex items-center space-x-6">
                      <div className="shrink-0">
                          {logoPreview ? (
                              <img className="h-16 w-16 object-cover rounded-md" src={logoPreview} alt="Current Logo" />
                          ) : (
                              <div className="h-16 w-16 bg-gray-100 rounded-md flex items-center justify-center text-gray-400">
                                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                              </div>
                          )}
                      </div>
                      <label className="block">
                          <span className="sr-only">Choose pharmacy logo</span>
                          <input type="file" onChange={handleLogoChange} accept="image/png, image/jpeg, image/gif"
                              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-primary hover:file:bg-blue-100"
                          />
                      </label>
                  </div>
              </div>
              
              <div className="flex justify-end">
                  <button type="submit" className="justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
                      Save Settings
                  </button>
              </div>
          </form>
      </div>
      
      <h4 className="text-xl font-semibold text-gray-700 mt-12">User Management</h4>
      {loading && <p className="mt-4 text-gray-500">Loading users...</p>}
      {error && <p className="mt-4 text-red-500">{error}</p>}

      {!loading && !error && (
        <div className="flex flex-col mt-6">
          <div className="-my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
            <div className="py-2 align-middle inline-block min-w-full sm:px-6 lg:px-8">
              <div className="shadow overflow-hidden border-b border-gray-200 sm:rounded-lg">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User ID</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Username</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {users.map((user) => (
                      <tr key={user.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap"><div className="text-sm text-gray-900">{user.id}</div></td>
                        <td className="px-6 py-4 whitespace-nowrap"><div className="text-sm font-medium text-gray-900">{user.username}</div></td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                              user.role === 'admin' 
                              ? 'bg-indigo-100 text-indigo-800' 
                              : 'bg-green-100 text-green-800'
                          }`}>
                            {user.role}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Admin;