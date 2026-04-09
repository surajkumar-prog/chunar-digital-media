import { useState, useEffect, FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { MonitorPlay, CheckCircle } from 'lucide-react';

export function MCN() {
  const { user, token } = useAuth();
  const [requests, setRequests] = useState<any[]>([]);
  const [ytChannel, setYtChannel] = useState('');
  const [message, setMessage] = useState('');

  const fetchRequests = async () => {
    const res = await fetch('/api/mcn', { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) setRequests(await res.json());
  };

  useEffect(() => {
    fetchRequests();
  }, [token]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/mcn', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ yt_channel: ytChannel })
    });
    if (res.ok) {
      setYtChannel('');
      setMessage('MCN request submitted successfully.');
      fetchRequests();
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const handleStatusUpdate = async (id: number, status: string) => {
    await fetch(`/api/mcn/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status })
    });
    fetchRequests();
  };

  return (
    <div className="max-w-4xl mx-auto">
      {message && (
        <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg flex items-center text-green-700 dark:text-green-400">
          <CheckCircle className="mr-2" size={20} />
          {message}
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center">
            <MonitorPlay className="mr-2 text-indigo-600 dark:text-indigo-400" /> MCN Network Join Request
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Submit your YouTube channel to join our Multi-Channel Network.</p>
        </div>
        
        <div className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4 max-w-xl">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">YouTube Channel Link</label>
              <input type="url" required value={ytChannel} onChange={(e) => setYtChannel(e.target.value)} className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500" placeholder="https://youtube.com/c/..." />
            </div>
            <button type="submit" className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors">Submit Request</button>
          </form>

          <div className="mt-10">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Your Requests</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-500 dark:text-gray-400">
                <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-300">
                  <tr>
                    <th className="px-6 py-3">Channel Link</th>
                    {user?.role === 'admin' && <th className="px-6 py-3">User</th>}
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map(req => (
                    <tr key={req.id} className="border-b dark:border-gray-700">
                      <td className="px-6 py-4">
                        <a href={req.yt_channel} target="_blank" rel="noreferrer" className="text-indigo-600 dark:text-indigo-400 hover:underline">{req.yt_channel}</a>
                      </td>
                      {user?.role === 'admin' && <td className="px-6 py-4">{req.user_name}</td>}
                      <td className="px-6 py-4">{new Date(req.created_at).toLocaleDateString()}</td>
                      <td className="px-6 py-4">
                        {user?.role === 'admin' ? (
                          <select value={req.status} onChange={(e) => handleStatusUpdate(req.id, e.target.value)} className="text-xs border rounded p-1 dark:bg-gray-800 dark:border-gray-600 dark:text-white">
                            <option value="Pending">Pending</option>
                            <option value="Approved">Approved</option>
                            <option value="Rejected">Rejected</option>
                          </select>
                        ) : (
                          <span className={`text-xs px-2.5 py-0.5 rounded-full ${req.status === 'Approved' ? 'bg-green-100 text-green-800' : req.status === 'Rejected' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'}`}>{req.status}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {requests.length === 0 && (
                    <tr>
                      <td colSpan={user?.role === 'admin' ? 4 : 3} className="px-6 py-4 text-center">No requests found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
