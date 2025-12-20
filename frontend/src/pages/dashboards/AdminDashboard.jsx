import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../store/authStore';
import { complaintService } from '../../services/complaintService';
import { userService } from '../../services/userService';
import { departmentService } from '../../services/departmentService';
import UserManagement from '../../components/UserManagement';
import LanguageSelector from '../../components/LanguageSelector';
import toast from 'react-hot-toast';
import {
  FaSignOutAlt,
  FaUsers,
  FaFileAlt,
  FaCheckCircle,
  FaClock,
  FaExclamationTriangle,
  FaChartLine,
  FaUserPlus,
  FaSearch,
  FaEdit,
  FaTrash,
  FaEye
} from 'react-icons/fa';

const AdminDashboard = () => {
  const { t } = useTranslation();
  const { user, logout } = useAuthStore();
  const [activeTab, setActiveTab] = useState('overview'); // overview, complaints, users, manage-users
  const [stats, setStats] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    status: '',
    department: '',
    priority: '',
    search: ''
  });
  const [userFilters, setUserFilters] = useState({
    role: '',
    department: '',
    search: '',
    isActive: 'true'
  });
  const [pagination, setPagination] = useState({ page: 1, pages: 1 });

  useEffect(() => {
    fetchData();
    fetchDepartments();
  }, []);

  useEffect(() => {
    if (activeTab === 'complaints') {
      fetchComplaints();
    } else if (activeTab === 'users') {
      fetchUsers();
    }
  }, [activeTab, filters, userFilters, pagination.page]);

  const fetchData = async () => {
    try {
      const [statsRes, userStatsRes] = await Promise.all([
        complaintService.getStats(),
        userService.getUserStats()
      ]);
      setStats({ ...statsRes.data, ...userStatsRes.data });
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    try {
      const { data } = await departmentService.getDepartments();
      setDepartments(data);
    } catch (error) {
      console.error('Failed to fetch departments:', error);
    }
  };

  const fetchComplaints = async () => {
    try {
      const params = {
        page: pagination.page,
        limit: 20,
        ...filters
      };
      Object.keys(params).forEach(key => params[key] === '' && delete params[key]);
      
      const response = await complaintService.getComplaints(params);
      // Handle response structure - check if data is nested
      const responseData = response.data?.data || response.data;
      setComplaints(responseData.complaints || []);
      if (responseData.pagination) {
        setPagination(prev => ({ ...prev, pages: responseData.pagination.pages }));
      }
    } catch (error) {
      console.error('Failed to load complaints:', error);
      toast.error('Failed to load complaints');
    }
  };

  const fetchUsers = async () => {
    try {
      const params = {
        page: pagination.page,
        limit: 20,
        ...userFilters
      };
      Object.keys(params).forEach(key => params[key] === '' && delete params[key]);
      
      const response = await userService.getUsers(params);
      // Handle response structure - check if data is nested
      const responseData = response.data?.data || response.data;
      setUsers(responseData.users || []);
      if (responseData.pagination) {
        setPagination(prev => ({ ...prev, pages: responseData.pagination.pages }));
      }
    } catch (error) {
      console.error('Failed to load users:', error);
      toast.error('Failed to load users');
    }
  };

  const handleToggleUserStatus = async (userId, currentStatus) => {
    try {
      await userService.updateUser(userId, { isActive: !currentStatus });
      toast.success(`User ${!currentStatus ? 'activated' : 'deactivated'} successfully`);
      fetchUsers();
    } catch (error) {
      toast.error('Failed to update user status');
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
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-slate-300">{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      {/* Header */}
      <header className="bg-slate-900/80 backdrop-blur-sm border-b border-slate-700 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-white">{t('dashboard.overview')}</h1>
              <p className="text-sm text-slate-400">{t('dashboard.welcome')}, {user?.name}</p>
            </div>
            <div className="flex items-center space-x-4">
              <LanguageSelector variant="compact" />
              <button
                onClick={handleLogout}
                className="flex items-center space-x-2 px-4 py-2 text-slate-300 hover:text-red-400 hover:bg-red-900/30 rounded-md transition"
              >
                <FaSignOutAlt />
                <span>{t('nav.logout')}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-lg shadow-sm mb-6">
          <div className="flex border-b border-slate-700">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-6 py-3 font-medium ${
                activeTab === 'overview'
                  ? 'text-blue-400 border-b-2 border-blue-400'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FaChartLine className="inline mr-2" />
              {t('dashboard.overview')}
            </button>
            <button
              onClick={() => setActiveTab('complaints')}
              className={`px-6 py-3 font-medium ${
                activeTab === 'complaints'
                  ? 'text-blue-400 border-b-2 border-blue-400'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FaFileAlt className="inline mr-2" />
              {t('dashboard.complaintManagement')}
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={`px-6 py-3 font-medium ${
                activeTab === 'users'
                  ? 'text-blue-400 border-b-2 border-blue-400'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FaUsers className="inline mr-2" />
              {t('dashboard.userManagement')}
            </button>
            <button
              onClick={() => setActiveTab('manage-users')}
              className={`px-6 py-3 font-medium ${
                activeTab === 'manage-users'
                  ? 'text-blue-400 border-b-2 border-blue-400'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FaUserPlus className="inline mr-2" />
              {t('dashboard.manageUsers')}
            </button>
          </div>
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && stats && (
          <div className="space-y-6">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard
                title={t('dashboard.totalComplaints')}
                value={stats.total?.[0]?.count || stats.totalComplaints || 0}
                icon={<FaFileAlt className="text-3xl text-blue-600" />}
              />
              <StatCard
                title={t('dashboard.pending')}
                value={stats.byStatus?.find(s => s._id === 'pending')?.count || stats.pendingComplaints || 0}
                icon={<FaClock className="text-3xl text-yellow-600" />}
              />
              <StatCard
                title={t('dashboard.resolved')}
                value={stats.byStatus?.find(s => s._id === 'resolved')?.count || stats.resolvedComplaints || 0}
                icon={<FaCheckCircle className="text-3xl text-green-600" />}
              />
              <StatCard
                title={t('dashboard.userManagement')}
                value={stats.totalUsers || 0}
                icon={<FaUsers className="text-3xl text-purple-600" />}
              />
            </div>

            {/* SLA Breach Alert */}
            {(stats.breachedComplaints || 0) > 0 && (
              <div className="bg-red-900/50 border-l-4 border-red-500 p-4 rounded-md">
                <div className="flex items-center">
                  <FaExclamationTriangle className="text-red-400 text-xl mr-3" />
                  <div>
                    <h3 className="text-red-300 font-semibold">SLA Breach Alert</h3>
                    <p className="text-red-400 text-sm">
                      {stats.breachedComplaints} complaints have exceeded their resolution time
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Department Stats */}
            {stats.byDepartment && stats.byDepartment.length > 0 && (
              <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-lg shadow p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Complaints by Department</h3>
                <div className="space-y-3">
                  {stats.byDepartment.map((dept) => (
                    <div key={dept._id} className="flex items-center justify-between p-4 bg-slate-900/50 rounded border border-slate-700">
                      <span className="font-medium text-white">{dept.name}</span>
                      <span className="text-2xl font-bold text-blue-400">{dept.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Role Distribution */}
            {stats.roleDistribution && (
              <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-lg shadow p-6">
                <h3 className="text-lg font-semibold text-white mb-4">User Distribution by Role</h3>
                <div className="space-y-3">
                  {Object.entries(stats.roleDistribution).map(([role, count]) => (
                    <div key={role} className="flex items-center justify-between">
                      <span className="text-slate-300 capitalize">{role.replace('_', ' ')}</span>
                      <span className="text-white font-semibold">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Complaints Tab */}
        {activeTab === 'complaints' && (
          <div className="space-y-6">
            {/* Filters */}
            <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-lg shadow p-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <input
                  type="text"
                  placeholder="Search complaints..."
                  value={filters.search}
                  onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                  className="px-4 py-2 bg-slate-700 border border-slate-600 text-white placeholder-slate-400 rounded-md"
                />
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
                  <option value="closed">Closed</option>
                </select>
                <select
                  value={filters.department}
                  onChange={(e) => setFilters({ ...filters, department: e.target.value })}
                  className="px-4 py-2 bg-slate-700 border border-slate-600 text-white rounded-md"
                >
                  <option value="">All Departments</option>
                  {departments.map(dept => (
                    <option key={dept._id} value={dept._id}>{dept.name}</option>
                  ))}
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
              </div>
            </div>

            {/* Complaints Table */}
            <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-lg shadow overflow-hidden">
              <table className="min-w-full divide-y divide-slate-700">
                <thead className="bg-slate-900/50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">ID</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Title</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Department</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Priority</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Created</th>
                  </tr>
                </thead>
                <tbody className="bg-slate-900/30 divide-y divide-slate-700">
                  {complaints.map((complaint) => (
                    <tr key={complaint._id} className="hover:bg-slate-800/50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-white">
                        {complaint.complaintId}
                      </td>
                      <td className="px-6 py-4 text-sm text-white">{complaint.title}</td>
                      <td className="px-6 py-4 text-sm text-slate-300">{complaint.department?.name}</td>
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
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-300">
                        {new Date(complaint.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="flex justify-center space-x-2">
                {Array.from({ length: Math.min(pagination.pages, 5) }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    onClick={() => setPagination(prev => ({ ...prev, page }))}
                    className={`px-4 py-2 rounded ${
                      pagination.page === page
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div className="space-y-6">
            {/* Filters */}
            <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-lg shadow p-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <input
                  type="text"
                  placeholder="Search users..."
                  value={userFilters.search}
                  onChange={(e) => setUserFilters({ ...userFilters, search: e.target.value })}
                  className="px-4 py-2 bg-slate-700 border border-slate-600 text-white placeholder-slate-400 rounded-md"
                />
                <select
                  value={userFilters.department}
                  onChange={(e) => setUserFilters({ ...userFilters, department: e.target.value })}
                  className="px-4 py-2 bg-slate-700 border border-slate-600 text-white rounded-md"
                >
                  <option value="">All Departments</option>
                  {departments.map(dept => (
                    <option key={dept._id} value={dept._id}>{dept.name}</option>
                  ))}
                </select>
                <select
                  value={userFilters.isActive}
                  onChange={(e) => setUserFilters({ ...userFilters, isActive: e.target.value })}
                  className="px-4 py-2 bg-slate-700 border border-slate-600 text-white rounded-md"
                >
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                  <option value="">All</option>
                </select>
              </div>
            </div>

            {/* Users Table */}
            <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-lg shadow overflow-hidden">
              <table className="min-w-full divide-y divide-slate-700">
                <thead className="bg-slate-900/50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Phone</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Role</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Department</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-slate-900/30 divide-y divide-slate-700">
                  {users.map((usr) => (
                    <tr key={usr._id} className="hover:bg-slate-800/50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-white">
                        {usr.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-300">{usr.phone}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-300 capitalize">
                        {usr.role?.name?.replace('_', ' ')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-300">
                        {usr.department?.name || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          usr.isActive ? 'bg-green-900/50 text-green-300 border border-green-700' : 'bg-red-900/50 text-red-300 border border-red-700'
                        }`}>
                          {usr.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm space-x-3">
                        <button
                          onClick={() => handleToggleUserStatus(usr._id, usr.isActive)}
                          className={usr.isActive ? 'text-red-400 hover:text-red-300' : 'text-green-400 hover:text-green-300'}
                        >
                          {usr.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Manage Users Tab */}
        {activeTab === 'manage-users' && (
          <UserManagement />
        )}
      </div>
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
  return colors[status] || colors.pending;
};

const getPriorityColor = (priority) => {
  const colors = {
    P1: 'bg-red-900/50 text-red-300 border border-red-700',
    P2: 'bg-orange-900/50 text-orange-300 border border-orange-700',
    P3: 'bg-yellow-900/50 text-yellow-300 border border-yellow-700',
    P4: 'bg-green-900/50 text-green-300 border border-green-700'
  };
  return colors[priority] || colors.P3;
};

export default AdminDashboard;
