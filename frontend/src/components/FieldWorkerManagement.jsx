import { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { roleService } from '../services/roleService';
import api from '../services/api';
import toast from 'react-hot-toast';

const FieldWorkerManagement = ({ canAddWorkers = true }) => {
  const { user } = useAuthStore();
  const [fieldWorkers, setFieldWorkers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    language: 'en'
  });

  useEffect(() => {
    fetchFieldWorkers();
  }, []);

  const fetchFieldWorkers = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/users', {
        params: {
          department: user?.department?._id,
          role: await getFieldWorkerRoleId()
        }
      });
      setFieldWorkers(data.data?.users || []);
    } catch (error) {
      console.error('Failed to fetch field workers:', error);
      setFieldWorkers([]);
    } finally {
      setLoading(false);
    }
  };

  const getFieldWorkerRoleId = async () => {
    try {
      const { data } = await roleService.getRoles();
      const fieldWorkerRole = data.find(role => role.name === 'field_worker');
      return fieldWorkerRole?._id;
    } catch (error) {
      console.error('Failed to get field worker role:', error);
      return null;
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name || !formData.phone) {
      toast.error('Name and phone are required');
      return;
    }

    if (!formData.password || formData.password.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }

    try {
      setLoading(true);
      const fieldWorkerRoleId = await getFieldWorkerRoleId();
      
      if (!fieldWorkerRoleId) {
        toast.error('Field worker role not found');
        return;
      }

      await api.post('/users', {
        name: formData.name,
        phone: formData.phone,
        email: formData.email || undefined,
        password: formData.password,
        role: fieldWorkerRoleId,
        department: user?.department?._id,
        language: formData.language
      });

      toast.success('Field worker added successfully');
      setShowModal(false);
      setFormData({
        name: '',
        phone: '',
        email: '',
        password: '',
        language: 'en'
      });
      fetchFieldWorkers();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add field worker');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteWorker = async (workerId) => {
    if (!confirm('Are you sure you want to remove this field worker?')) return;

    try {
      await api.delete(`/users/${workerId}`);
      toast.success('Field worker removed successfully');
      fetchFieldWorkers();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to remove field worker');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">Field Worker Management</h2>
          <p className="text-sm text-slate-400 mt-1">
            Manage field workers for {user?.department?.name}
          </p>
        </div>
        {canAddWorkers && (
          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            + Add Field Worker
          </button>
        )}
      </div>

      {/* Field Workers List */}
      <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-slate-700">
          <thead className="bg-slate-900/50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Phone</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Email</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-slate-900/30 divide-y divide-slate-700">
            {loading ? (
              <tr>
                <td colSpan="5" className="px-6 py-4 text-center text-slate-400">Loading...</td>
              </tr>
            ) : fieldWorkers.length === 0 ? (
              <tr>
                <td colSpan="5" className="px-6 py-4 text-center text-slate-400">
                  No field workers found. Add your first field worker to get started.
                </td>
              </tr>
            ) : (
              fieldWorkers.map(worker => (
                <tr key={worker._id} className="hover:bg-slate-800/50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-white">{worker.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-300">{worker.phone}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-300">
                    {worker.email || 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      worker.isActive ? 'bg-green-900/50 text-green-300 border border-green-700' : 'bg-red-900/50 text-red-300 border border-red-700'
                    }`}>
                      {worker.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <button
                      onClick={() => handleDeleteWorker(worker._id)}
                      className="text-red-400 hover:text-red-300"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add Field Worker Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-800 border border-slate-700 rounded-lg max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-white">Add Field Worker</h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300">Full Name *</label>
                <input
                  type="text"
                  name="name"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  className="mt-1 block w-full px-3 py-2 bg-slate-700 border border-slate-600 text-white rounded-md"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300">Phone Number *</label>
                <input
                  type="tel"
                  name="phone"
                  required
                  pattern="[6-9][0-9]{9}"
                  placeholder="10-digit mobile number"
                  value={formData.phone}
                  onChange={handleChange}
                  className="mt-1 block w-full px-3 py-2 bg-slate-700 border border-slate-600 text-white placeholder-slate-400 rounded-md"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300">Email (Optional)</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="mt-1 block w-full px-3 py-2 bg-slate-700 border border-slate-600 text-white rounded-md"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300">Password *</label>
                <input
                  type="password"
                  name="password"
                  required
                  minLength="8"
                  value={formData.password}
                  onChange={handleChange}
                  className="mt-1 block w-full px-3 py-2 bg-slate-700 border border-slate-600 text-white rounded-md"
                />
                <p className="mt-1 text-xs text-slate-400">Minimum 8 characters</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300">Preferred Language</label>
                <select
                  name="language"
                  value={formData.language}
                  onChange={handleChange}
                  className="mt-1 block w-full px-3 py-2 bg-slate-700 border border-slate-600 text-white rounded-md"
                >
                  <option value="en">English</option>
                  <option value="hi">Hindi</option>
                  <option value="mr">Marathi</option>
                  <option value="ta">Tamil</option>
                  <option value="te">Telugu</option>
                  <option value="kn">Kannada</option>
                  <option value="gu">Gujarati</option>
                </select>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2 border border-slate-600 rounded-md text-slate-300 hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading ? 'Adding...' : 'Add Worker'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FieldWorkerManagement;
