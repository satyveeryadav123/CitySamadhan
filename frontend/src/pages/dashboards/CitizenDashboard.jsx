import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../store/authStore';
import { complaintService } from '../../services/complaintService';
import { FaPlus, FaList, FaChartBar, FaSignOutAlt, FaEye } from 'react-icons/fa';
import toast from 'react-hot-toast';
import FileComplaintModal from '../../components/FileComplaintModal';
import ComplaintsListModal from '../../components/ComplaintsListModal';
import ComplaintDetailModal from '../../components/ComplaintDetailModal';
import LanguageSelector from '../../components/LanguageSelector';

const CitizenDashboard = () => {
  const { t } = useTranslation();
  const { user, logout } = useAuthStore();
  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showFileModal, setShowFileModal] = useState(false);
  const [showListModal, setShowListModal] = useState(false);
  const [selectedComplaintId, setSelectedComplaintId] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  useEffect(() => {
    fetchComplaints();
    fetchStats();
  }, []);

  const fetchComplaints = async () => {
    try {
      const { data } = await complaintService.getComplaints({ page: 1, limit: 5 });
      setComplaints(data.complaints || []);
    } catch (error) {
      toast.error('Failed to load complaints');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const { data } = await complaintService.getStats();
      setStats(data);
    } catch (error) {
      console.error('Failed to load stats');
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
  };

  const handleComplaintSuccess = (newComplaint) => {
    fetchComplaints();
    fetchStats();
    toast.success(`Complaint ${newComplaint.complaintId} filed successfully!`);
  };

  const handleFileComplaintClick = () => {
    console.log('File complaint clicked');
    setShowFileModal(true);
  };

  const handleViewAllClick = () => {
    console.log('View all complaints clicked');
    setShowListModal(true);
  };

  const handleViewComplaint = (complaintId) => {
    console.log('View complaint clicked:', complaintId);
    setSelectedComplaintId(complaintId);
    setShowDetailModal(true);
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-900/50 text-yellow-300 border border-yellow-700',
      assigned: 'bg-blue-900/50 text-blue-300 border border-blue-700',
      in_progress: 'bg-purple-900/50 text-purple-300 border border-purple-700',
      resolved: 'bg-green-900/50 text-green-300 border border-green-700',
      closed: 'bg-slate-700 text-slate-300 border border-slate-600',
      rejected: 'bg-red-900/50 text-red-300 border border-red-700'
    };
    return colors[status] || colors.pending;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      {/* Header */}
      <header className="bg-slate-900/80 backdrop-blur-sm border-b border-slate-700 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-white">{t('dashboard.overview')}</h1>
            <p className="text-sm text-slate-400">{t('dashboard.welcome')}, {user?.name}</p>
          </div>
          <div className="flex items-center gap-4">
            <LanguageSelector variant="compact" />
            <button
              onClick={handleLogout}
              className="flex items-center space-x-2 text-slate-300 hover:text-red-400"
            >
              <FaSignOutAlt />
              <span>{t('nav.logout')}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <StatCard
            title={t('dashboard.totalComplaints')}
            value={stats?.total?.[0]?.count || 0}
            icon={<FaList className="text-3xl text-blue-400" />}
          />
          <StatCard
            title={t('dashboard.pending')}
            value={stats?.byStatus?.find(s => s._id === 'pending')?.count || 0}
            icon={<FaChartBar className="text-3xl text-yellow-400" />}
          />
          <StatCard
            title={t('dashboard.inProgress')}
            value={stats?.byStatus?.find(s => s._id === 'in_progress')?.count || 0}
            icon={<FaChartBar className="text-3xl text-purple-400" />}
          />
          <StatCard
            title={t('dashboard.resolved')}
            value={stats?.byStatus?.find(s => s._id === 'resolved')?.count || 0}
            icon={<FaChartBar className="text-3xl text-green-400" />}
          />
        </div>

        {/* Quick Actions */}
        <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-lg shadow p-6 mb-8">
          <h2 className="text-lg font-semibold text-white mb-4">{t('dashboard.overview')}</h2>
          <div className="grid md:grid-cols-3 gap-4">
            <ActionButton
              icon={<FaPlus />}
              title={t('dashboard.newComplaint')}
              description={t('complaint.title')}
              onClick={handleFileComplaintClick}
            />
            <ActionButton
              icon={<FaList />}
              title={t('dashboard.myComplaints')}
              description={t('dashboard.myComplaints')}
              onClick={handleViewAllClick}
            />
            <ActionButton
              icon={<FaChartBar />}
              title={t('nav.trackComplaint')}
              description={t('tracker.subtitle')}
              onClick={handleViewAllClick}
            />
          </div>
        </div>

        {/* Recent Complaints */}
        <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-lg shadow">
          <div className="px-6 py-4 border-b border-slate-700">
            <h2 className="text-lg font-semibold text-white">{t('dashboard.recentActivity')}</h2>
          </div>
          <div className="p-6">
            {loading ? (
              <p className="text-center text-slate-400">{t('common.loading')}</p>
            ) : complaints.length === 0 ? (
              <p className="text-center text-slate-400">{t('common.noData')}</p>
            ) : (
              <div className="space-y-4">
                {complaints.map((complaint) => (
                  <div key={complaint._id} className="border border-slate-700 rounded-lg p-4 hover:border-blue-500/50 transition bg-slate-900/50">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <span className="font-semibold text-white">{complaint.complaintId}</span>
                          <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(complaint.status)}`}>
                            {complaint.status}
                          </span>
                          {complaint.sla?.breached && (
                            <span className="px-2 py-1 text-xs rounded-full bg-red-900/50 text-red-300 border border-red-700">
                              SLA Breached
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1 font-medium text-white">{complaint.title}</h3>
                        <p className="mt-1 text-sm text-slate-400 line-clamp-2">{complaint.description}</p>
                        <div className="mt-2 flex items-center space-x-4 text-xs text-slate-500">
                          <span>📍 {complaint.location?.address || 'No location'}</span>
                          <span>🏢 {complaint.department?.name}</span>
                          <span>⏰ {new Date(complaint.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleViewComplaint(complaint._id)}
                        className="ml-4 px-3 py-1 text-sm text-blue-400 hover:text-blue-300 hover:bg-blue-900/30 rounded-md flex items-center space-x-1"
                      >
                        <FaEye />
                        <span>View</span>
                      </button>
                    </div>
                  </div>
                ))}
                <button
                  onClick={() => setShowListModal(true)}
                  className="w-full py-2 text-sm text-blue-400 hover:text-blue-300 font-medium"
                >
                  View All Complaints →
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      <FileComplaintModal
        isOpen={showFileModal}
        onClose={() => setShowFileModal(false)}
        onSuccess={handleComplaintSuccess}
      />
      <ComplaintsListModal
        isOpen={showListModal}
        onClose={() => setShowListModal(false)}
      />
      <ComplaintDetailModal
        isOpen={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        complaintId={selectedComplaintId}
        onUpdate={() => {
          fetchComplaints();
          fetchStats();
        }}
      />
    </div>
  );
};

const StatCard = ({ title, value, icon }) => (
  <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-lg shadow p-6">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-slate-400">{title}</p>
        <p className="text-2xl font-bold text-white mt-1">{value}</p>
      </div>
      {icon}
    </div>
  </div>
);

const ActionButton = ({ icon, title, description, onClick }) => (
  <button
    onClick={onClick}
    className="flex items-start space-x-3 p-4 border-2 border-slate-700 rounded-lg hover:border-blue-500 hover:bg-blue-900/20 transition text-left"
  >
    <div className="text-2xl text-blue-400">{icon}</div>
    <div>
      <h3 className="font-semibold text-white">{title}</h3>
      <p className="text-sm text-slate-400">{description}</p>
    </div>
  </button>
);

export default CitizenDashboard;
