import { useState, FormEvent, ChangeEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { UserCircle, Lock, Camera, CheckCircle } from 'lucide-react';

export function Account() {
  const { user, token, refreshUser } = useAuth();
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [photoMessage, setPhotoMessage] = useState('');

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/account/password', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ password })
    });
    if (res.ok) {
      setPassword('');
      setMessage('Password updated successfully.');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const formData = new FormData();
      formData.append('profile_photo', e.target.files[0]);
      
      const res = await fetch('/api/account/photo', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      
      if (res.ok) {
        setPhotoMessage('Profile photo updated.');
        refreshUser();
        setTimeout(() => setPhotoMessage(''), 3000);
      }
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center">
            <UserCircle className="mr-2 text-indigo-600 dark:text-indigo-400" /> Profile Information
          </h2>
        </div>
        <div className="p-6 flex flex-col md:flex-row items-center md:items-start gap-8">
          <div className="flex flex-col items-center space-y-4">
            <div className="relative">
              {user?.profile_photo ? (
                <img src={`/uploads/profiles/${user.profile_photo}`} alt="Profile" className="w-32 h-32 rounded-full object-cover border-4 border-gray-100 dark:border-gray-700" />
              ) : (
                <div className="w-32 h-32 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center text-indigo-600 dark:text-indigo-300 text-4xl font-bold">
                  {user?.name.charAt(0)}
                </div>
              )}
              <label className="absolute bottom-0 right-0 bg-indigo-600 hover:bg-indigo-700 text-white p-2 rounded-full cursor-pointer shadow-lg transition-colors">
                <Camera size={16} />
                <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
              </label>
            </div>
            {photoMessage && <p className="text-sm text-green-600 dark:text-green-400">{photoMessage}</p>}
          </div>
          
          <div className="flex-1 space-y-4 w-full">
            <div>
              <label className="block text-sm font-medium text-gray-500 dark:text-gray-400">Full Name</label>
              <p className="mt-1 text-lg font-medium text-gray-900 dark:text-white">{user?.name}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500 dark:text-gray-400">Email Address</label>
              <p className="mt-1 text-lg font-medium text-gray-900 dark:text-white">{user?.email}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500 dark:text-gray-400">Role</label>
              <p className="mt-1 text-lg font-medium text-gray-900 dark:text-white capitalize">{user?.role}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center">
            <Lock className="mr-2 text-indigo-600 dark:text-indigo-400" /> Change Password
          </h2>
        </div>
        <div className="p-6">
          {message && (
            <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg flex items-center text-green-700 dark:text-green-400">
              <CheckCircle className="mr-2" size={20} />
              {message}
            </div>
          )}
          <form onSubmit={handlePasswordSubmit} className="max-w-md space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">New Password</label>
              <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500" placeholder="••••••••" />
            </div>
            <button type="submit" className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors">Update Password</button>
          </form>
        </div>
      </div>
    </div>
  );
}
