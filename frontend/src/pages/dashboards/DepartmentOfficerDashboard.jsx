import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../store/authStore';
import { complaintService } from '../../services/complaintService';
import { userService } from '../../services/userService';
import FieldWorkerManagement from '../../components/FieldWorkerManagement';
import LanguageSelector from '../../components/LanguageSelector';
import toast from 'react-hot-toast';
import {
  FaSignOutAlt,
  FaFileAlt,
  FaCheckCircle,
  FaClock,
  FaUsers,
  FaUserPlus,
  FaEye,
  FaTasks
} from 'react-icons/fa';

const DepartmentOfficerDashboard = () => {
  const { t } = useTranslation();
  const { user, logout } = useAuthStore();
  const isDepartmentHead = user?.role === 'department_head';
  const [activeTab, setActiveTab] = useState('complaints');
  const [complaints, setComplaints] = useState([]);
  const [fieldWorkers, setFieldWorkers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    status: '',
    priority: '',
    assignedTo: ''
  });
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedWorker, setSelectedWorker] = useState('');

  useEffect(() => {
    fetchData();
    fetchFieldWorkers();
  }, []);

  useEffect(() => {
    if (activeTab === 'complaints') {
      fetchComplaints();
    }
  }, [activeTab, filters]);

  const fetchData = async () => {
    try {
      const { data } = await complaintService.getStats();
      setStats(data);
    } catch (error) {
      toast.error('Failed to load stats');
    } finally {
      setLoading(false);
    }
  };

  const fetchComplaints = async () => {
    try {
      const params = {
        department: user?.department?._id,
        ...filters
      };
      Object.keys(params).forEach(key => params[key] === '' && delete params[key]);
      
      const { data } = await complaintService.getComplaints(params);
      setComplaints(data.complaints);
    } catch (error) {
      toast.error('Failed to load complaints');
    }
  };

  const fetchFieldWorkers = async () => {
    try {
      const { data } = await userService.getFieldWorkers(user?.department?._id);
      // Handle nested response structure
      setFieldWorkers(data.data || data.fieldWorkers || data || []);
    } catch (error) {
      console.error('Failed to fetch field workers:', error);
      setFieldWorkers([]);
    }
  };

  const handleAssignComplaint = async (complaintId, fieldWorkerId) => {
    try {
      console.log('Assigning complaint:', complaintId, 'to worker:', fieldWorkerId);
      const response = await complaintService.assignComplaint(complaintId, fieldWorkerId);
      console.log('Assignment response:', response);
      toast.success('Complaint assigned successfully');
      setShowAssignModal(false);
      setSelectedComplaint(null);
      setSelectedWorker('');
      // Refresh complaints list to show updated assignment
      await fetchComplaints();
    } catch (error) {
      console.error('Assignment error:', error);
      toast.error(error.response?.data?.message || 'Failed to assign complaint');
    }
  };

  const handleUpdateStatus = async (complaintId, newStatus, comment) => {
    try {
      await complaintService.updateStatus(complaintId, {
        status: newStatus,
        comment
      });
      toast.success('Status updated successfully');
      fetchComplaints();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400 mx-auto"></div>
          <p className="mt-4 text-slate-300">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      <header className="bg-slate-900/80 backdrop-blur-sm border-b border-slate-700 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-white">
                {isDepartmentHead ? 'Department Head Dashboard' : 'Department Officer Dashboard'}
              </h1>
              <p className="text-sm text-slate-400">
                {user?.department || 'Department'} • {user?.name} • <span className="text-blue-400 capitalize">{user?.role?.replace('_', ' ')}</span>
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center space-x-2 px-4 py-2 text-slate-300 hover:text-red-400 hover:bg-red-900/20 rounded-md transition"
            >
              <FaSignOutAlt />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-lg shadow-sm mb-6">
          <div className="flex border-b border-slate-700">
            <button
              onClick={() => setActiveTab('complaints')}
              className={`px-6 py-3 font-medium ${
                activeTab === 'complaints'
                  ? 'text-blue-400 border-b-2 border-blue-400'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FaFileAlt className="inline mr-2" />
              Complaints
            </button>
            <button
              onClick={() => setActiveTab('field-workers')}
              className={`px-6 py-3 font-medium ${
                activeTab === 'field-workers'
                  ? 'text-blue-400 border-b-2 border-blue-400'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FaUserPlus className="inline mr-2" />
              Field Workers
            </button>
          </div>
        </div>

        {/* Complaints Tab */}
        {activeTab === 'complaints' && (
          <>
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <StatCard
                title="Total Complaints"
                value={complaints.length}
                icon={<FaFileAlt className="text-3xl text-blue-400" />}
              />
              <StatCard
                title="Pending"
                value={complaints.filter(c => c.status === 'pending').length}
                icon={<FaClock className="text-3xl text-yellow-400" />}
              />
              <StatCard
                title="In Progress"
                value={complaints.filter(c => c.status === 'in_progress').length}
                icon={<FaTasks className="text-3xl text-purple-400" />}
              />
              <StatCard
                title="Resolved"
                value={complaints.filter(c => c.status === 'resolved').length}
                icon={<FaCheckCircle className="text-3xl text-green-400" />}
              />
            </div>

        {/* Filters */}
        <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-lg shadow p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="px-4 py-2 bg-slate-700 border border-slate-600 text-white rounded-md"
            >
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="assigned">Assigned</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
            </select>
            <select
              value={filters.priority}
              onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
              className="px-4 py-2 bg-slate-700 border border-slate-600 text-white rounded-md"
            >
              <option value="">All Priorities</option>
              <option value="P1">P1 - Critical</option>
              <option value="P2">P2 - High</option>
              <option value="P3">P3 - Medium</option>
              <option value="P4">P4 - Low</option>
            </select>
            <select
              value={filters.assignedTo}
              onChange={(e) => setFilters({ ...filters, assignedTo: e.target.value })}
              className="px-4 py-2 bg-slate-700 border border-slate-600 text-white rounded-md"
            >
              <option value="">All Workers</option>
              {Array.isArray(fieldWorkers) && fieldWorkers.map(worker => (
                <option key={worker._id} value={worker._id}>{worker.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Complaints Table */}
        <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-700">
            <h2 className="text-lg font-semibold text-white">Department Complaints</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-700">
              <thead className="bg-slate-900/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Title</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Priority</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Assigned To</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Created</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-slate-900/30 divide-y divide-slate-700">
                {complaints.map((complaint) => (
                  <tr key={complaint._id} className="hover:bg-slate-800/50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-white">
                      {complaint.complaintId}
                    </td>
                    <td className="px-6 py-4 text-sm text-white">{complaint.title}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(complaint.status)}`}>
                        {complaint.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs rounded-full ${getPriorityColor(complaint.priority)}`}>
                        {complaint.priority}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      {complaint.assignedTo?.name || 'Unassigned'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-300">
                      {new Date(complaint.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                      <button
                        onClick={() => {
                          setSelectedComplaint(complaint);
                          setShowAssignModal(true);
                        }}
                        className="text-blue-400 hover:text-blue-300"
                      >
                        Assign
                      </button>
                      <button className="text-blue-400 hover:text-blue-300">
                        <FaEye />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
          </>
        )}

        {/* Field Workers Tab */}
        {activeTab === 'field-workers' && (
          <FieldWorkerManagement canAddWorkers={true} />
        )}
      </div>

      {/* Assignment Modal */}
      {showAssignModal && selectedComplaint && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-slate-800 border border-slate-700 rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-semibold text-white mb-4">Assign Complaint</h3>
            <p className="text-sm text-slate-400 mb-4">
              Assign complaint <strong className="text-white">{selectedComplaint.complaintId}</strong> to a field worker
            </p>
            <select
              className="w-full px-4 py-2 bg-slate-700 border border-slate-600 text-white rounded-md mb-4"
              value={selectedWorker}
              onChange={(e) => setSelectedWorker(e.target.value)}
            >
              <option value="">Select field worker</option>
              {Array.isArray(fieldWorkers) && fieldWorkers.map(worker => (
                <option key={worker._id} value={worker._id}>{worker.name} ({worker.phone})</option>
              ))}
            </select>
            <div className="flex space-x-3">
              <button
                onClick={() => {
                  setShowAssignModal(false);
                  setSelectedComplaint(null);
                  setSelectedWorker('');
                }}
                className="flex-1 px-4 py-2 border border-slate-600 text-slate-300 rounded-md hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (selectedWorker) {
                    handleAssignComplaint(selectedComplaint._id, selectedWorker);
                    setSelectedWorker('');
                  } else {
                    toast.error('Please select a field worker');
                  }
                }}
                disabled={!selectedWorker}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Assign
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const StatCard = ({ title, value, icon }) => (
  <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-lg shadow p-6">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-slate-400">{title}</p>
        <p className="text-3xl font-bold text-white mt-2">{value}</p>
      </div>
      {icon}
    </div>
  </div>
);

const getStatusColor = (status) => {
  const colors = {
    pending: 'bg-yellow-900/50 text-yellow-300 border border-yellow-700',
    assigned: 'bg-blue-900/50 text-blue-300 border border-blue-700',
    in_progress: 'bg-purple-900/50 text-purple-300 border border-purple-700',
    resolved: 'bg-green-900/50 text-green-300 border border-green-700',
    closed: 'bg-gray-700 text-gray-300 border border-gray-600',
    rejected: 'bg-red-900/50 text-red-300 border border-red-700'
  };
  return colors[status] || 'bg-gray-700 text-gray-300 border border-gray-600';
};

const getPriorityColor = (priority) => {
  const colors = {
    P1: 'bg-red-900/50 text-red-300 border border-red-700',
    P2: 'bg-orange-900/50 text-orange-300 border border-orange-700',
    P3: 'bg-yellow-900/50 text-yellow-300 border border-yellow-700',
    P4: 'bg-green-900/50 text-green-300 border border-green-700'
  };
  return colors[priority] || 'bg-gray-700 text-gray-300 border border-gray-600';
};

export default DepartmentOfficerDashboard;
