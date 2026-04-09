import { useState, useEffect, FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { Youtube, CheckCircle } from 'lucide-react';

export function YTSolution() {
  const { user, token } = useAuth();
  const [claims, setClaims] = useState<any[]>([]);
  const [oacRequests, setOacRequests] = useState<any[]>([]);
  const [ytLink, setYtLink] = useState('');
  const [oacForm, setOacForm] = useState({ artist_name: '', topic_links: '', yt_channel: '' });
  const [message, setMessage] = useState('');

  const fetchData = async () => {
    const [claimsRes, oacRes] = await Promise.all([
      fetch('/api/yt-claims', { headers: { Authorization: `Bearer ${token}` } }),
      fetch('/api/oac', { headers: { Authorization: `Bearer ${token}` } })
    ]);
    if (claimsRes.ok) setClaims(await claimsRes.json());
    if (oacRes.ok) setOacRequests(await oacRes.json());
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const handleClaimSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/yt-claims', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ yt_link: ytLink })
    });
    if (res.ok) {
      setYtLink('');
      setMessage('Copyright claim submitted successfully.');
      fetchData();
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const handleOacSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/oac', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(oacForm)
    });
    if (res.ok) {
      setOacForm({ artist_name: '', topic_links: '', yt_channel: '' });
      setMessage('OAC request submitted successfully.');
      fetchData();
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const handleStatusUpdate = async (type: 'claim' | 'oac', id: number, status: string) => {
    await fetch(`/api/${type === 'claim' ? 'yt-claims' : 'oac'}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status })
    });
    fetchData();
  };

  return (
    <div className="space-y-8">
      {message && (
        <div className="p-4 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg flex items-center text-green-700 dark:text-green-400">
          <CheckCircle className="mr-2" size={20} />
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Copyright Claim Section */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center">
              <Youtube className="mr-2 text-red-600" /> Copyright Claim
            </h2>
          </div>
          <div className="p-6">
            <form onSubmit={handleClaimSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">YouTube Video Link</label>
                <input type="url" required value={ytLink} onChange={(e) => setYtLink(e.target.value)} className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500" placeholder="https://youtube.com/watch?v=..." />
              </div>
              <button type="submit" className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-colors">Submit Claim</button>
            </form>

            <div className="mt-8">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Recent Claims</h3>
              <div className="space-y-3">
                {claims.map(claim => (
                  <div key={claim.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <div className="truncate pr-4">
                      <a href={claim.yt_link} target="_blank" rel="noreferrer" className="text-sm text-indigo-600 dark:text-indigo-400 hover:underline truncate block">{claim.yt_link}</a>
                      {user?.role === 'admin' && <span className="text-xs text-gray-500">By: {claim.user_name}</span>}
                    </div>
                    {user?.role === 'admin' ? (
                      <select value={claim.status} onChange={(e) => handleStatusUpdate('claim', claim.id, e.target.value)} className="text-xs border rounded p-1 dark:bg-gray-800 dark:border-gray-600 dark:text-white">
                        <option value="Pending">Pending</option>
                        <option value="Approved">Approved</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    ) : (
                      <span className={`text-xs px-2 py-1 rounded-full ${claim.status === 'Approved' ? 'bg-green-100 text-green-800' : claim.status === 'Rejected' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'}`}>{claim.status}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* OAC Submission Section */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center">
              <Youtube className="mr-2 text-red-600" /> OAC Submission
            </h2>
          </div>
          <div className="p-6">
            <form onSubmit={handleOacSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Artist Name</label>
                <input type="text" required value={oacForm.artist_name} onChange={(e) => setOacForm({...oacForm, artist_name: e.target.value})} className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">5 Topic Links (Comma separated)</label>
                <textarea required value={oacForm.topic_links} onChange={(e) => setOacForm({...oacForm, topic_links: e.target.value})} className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500" rows={3}></textarea>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">YouTube Channel Link</label>
                <input type="url" required value={oacForm.yt_channel} onChange={(e) => setOacForm({...oacForm, yt_channel: e.target.value})} className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500" />
              </div>
              <button type="submit" className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-colors">Submit OAC Request</button>
            </form>

            <div className="mt-8">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Recent OAC Requests</h3>
              <div className="space-y-3">
                {oacRequests.map(req => (
                  <div key={req.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <div className="truncate pr-4">
                      <p className="text-sm font-medium dark:text-white">{req.artist_name}</p>
                      {user?.role === 'admin' && <span className="text-xs text-gray-500">By: {req.user_name}</span>}
                    </div>
                    {user?.role === 'admin' ? (
                      <select value={req.status} onChange={(e) => handleStatusUpdate('oac', req.id, e.target.value)} className="text-xs border rounded p-1 dark:bg-gray-800 dark:border-gray-600 dark:text-white">
                        <option value="Pending">Pending</option>
                        <option value="Approved">Approved</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    ) : (
                      <span className={`text-xs px-2 py-1 rounded-full ${req.status === 'Approved' ? 'bg-green-100 text-green-800' : req.status === 'Rejected' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'}`}>{req.status}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
