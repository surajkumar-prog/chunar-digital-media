import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Download, Edit2, Check, X } from 'lucide-react';

export function AllReleases() {
  const { user, token } = useAuth();
  const [releases, setReleases] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({ status: '', isrc_code: '', upc_code: '' });

  const fetchReleases = async () => {
    const res = await fetch('/api/releases', {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.ok) {
      setReleases(await res.json());
    }
  };

  useEffect(() => {
    fetchReleases();
  }, [token]);

  const handleEditClick = (release: any) => {
    setEditingId(release.id);
    setEditForm({
      status: release.status,
      isrc_code: release.isrc_code || '',
      upc_code: release.upc_code || ''
    });
  };

  const handleSave = async (id: number) => {
    await fetch(`/api/releases/${id}`, {
      method: 'PUT',
      headers: { 
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}` 
      },
      body: JSON.stringify(editForm)
    });
    setEditingId(null);
    fetchReleases();
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'Approved': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case 'Rejected': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      default: return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">All Releases</h2>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-gray-500 dark:text-gray-400">
          <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-300">
            <tr>
              <th className="px-6 py-3">Song Name</th>
              <th className="px-6 py-3">Singer</th>
              {user?.role === 'admin' && <th className="px-6 py-3">User</th>}
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3">ISRC / UPC</th>
              <th className="px-6 py-3">Date</th>
              {user?.role === 'admin' && <th className="px-6 py-3">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {releases.map((release) => (
              <tr key={release.id} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">
                  {release.song_name}
                </td>
                <td className="px-6 py-4">{release.singer}</td>
                {user?.role === 'admin' && (
                  <td className="px-6 py-4">{release.user_name}</td>
                )}
                <td className="px-6 py-4">
                  {editingId === release.id ? (
                    <select 
                      value={editForm.status}
                      onChange={(e) => setEditForm({...editForm, status: e.target.value})}
                      className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block w-full p-2 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    >
                      <option value="Pending">Pending</option>
                      <option value="Approved">Approved</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  ) : (
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(release.status)}`}>
                      {release.status}
                    </span>
                  )}
                </td>
                <td className="px-6 py-4">
                  {editingId === release.id ? (
                    <div className="space-y-2">
                      <input type="text" placeholder="ISRC" value={editForm.isrc_code} onChange={(e) => setEditForm({...editForm, isrc_code: e.target.value})} className="w-full px-2 py-1 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white text-xs" />
                      <input type="text" placeholder="UPC" value={editForm.upc_code} onChange={(e) => setEditForm({...editForm, upc_code: e.target.value})} className="w-full px-2 py-1 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white text-xs" />
                    </div>
                  ) : (
                    <div className="text-xs">
                      <div><span className="font-semibold">ISRC:</span> {release.isrc_code || '-'}</div>
                      <div><span className="font-semibold">UPC:</span> {release.upc_code || '-'}</div>
                    </div>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {new Date(release.created_at).toLocaleDateString()}
                </td>
                {user?.role === 'admin' && (
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <a href={`/uploads/artwork/${release.artwork_path}`} download className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300" title="Download Artwork">
                        <Download size={18} />
                      </a>
                      <a href={`/uploads/tracks/${release.track_path}`} download className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300" title="Download Track">
                        <Download size={18} />
                      </a>
                      {editingId === release.id ? (
                        <>
                          <button onClick={() => handleSave(release.id)} className="text-green-600 hover:text-green-900 dark:text-green-400"><Check size={18} /></button>
                          <button onClick={() => setEditingId(null)} className="text-red-600 hover:text-red-900 dark:text-red-400"><X size={18} /></button>
                        </>
                      ) : (
                        <button onClick={() => handleEditClick(release)} className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-300">
                          <Edit2 size={18} />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
            {releases.length === 0 && (
              <tr>
                <td colSpan={user?.role === 'admin' ? 7 : 5} className="px-6 py-8 text-center text-gray-500">
                  No releases found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
