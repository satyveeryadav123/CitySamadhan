import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../store/authStore';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import LanguageSelector from '../../components/LanguageSelector';
import toast from 'react-hot-toast';
import {
  FaSignOutAlt,
  FaHome,
  FaFileAlt,
  FaCheckCircle,
  FaTimesCircle,
  FaEye,
  FaSearch,
  FaCube,
  FaExchangeAlt,
  FaClipboardList,
  FaUserCheck,
  FaFileContract
} from 'react-icons/fa';

const LandRegistryDashboard = () => {
  const { t } = useTranslation();
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('pending');
  const [properties, setProperties] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
    pendingVerification: 0,
    pendingApproval: 0,
    approved: 0,
    rejected: 0,
    pendingTransfers: 0
  });

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch properties based on tab
      const { data } = await api.get('/land/properties', {
        params: { status: activeTab === 'pending' ? 'pending_verification' : activeTab }
      });
      setProperties(data.data || []);

      // Fetch transfers
      const transfersRes = await api.get('/land/transfers');
      setTransfers(transfersRes.data.data || []);

      // Update stats
      setStats({
        pendingVerification: data.data?.filter(p => p.status === 'pending_verification').length || 0,
        pendingApproval: data.data?.filter(p => p.status === 'pending_approval').length || 0,
        approved: data.data?.filter(p => p.status === 'approved').length || 0,
        rejected: data.data?.filter(p => p.status === 'rejected').length || 0,
        pendingTransfers: transfersRes.data.data?.filter(t => t.status === 'pending').length || 0
      });
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleVerifyProperty = async (propertyId, action) => {
    try {
      await api.put(`/land/properties/${propertyId}/verify`, { action });
      toast.success(`Property ${action === 'approve' ? 'verified' : 'rejected'} successfully`);
      fetchData();
    } catch (error) {
      toast.error('Action failed');
    }
  };

  const handleApproveTransfer = async (transferId, action) => {
    try {
      await api.put(`/land/transfers/${transferId}/${action}`);
      toast.success(`Transfer ${action}d successfully`);
      fetchData();
    } catch (error) {
      toast.error('Action failed');
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending_verification: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
      pending_approval: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      approved: 'bg-green-500/20 text-green-400 border-green-500/30',
      rejected: 'bg-red-500/20 text-red-400 border-red-500/30',
      pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
      completed: 'bg-green-500/20 text-green-400 border-green-500/30'
    };
    return badges[status] || 'bg-gray-500/20 text-gray-400';
  };

  // Process Steps Component
  const ProcessSteps = () => (
    <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700 mb-6">
      <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
        <FaClipboardList className="mr-2 text-blue-400" />
        Land Registry Process / भूमि पंजीकरण प्रक्रिया
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-7 gap-2">
        {[
          { step: 1, title: 'Registration Request', hindi: 'पंजीकरण अनुरोध', icon: FaFileAlt },
          { step: 2, title: 'Ownership Verification', hindi: 'स्वामित्व सत्यापन', icon: FaUserCheck },
          { step: 3, title: 'Document Check', hindi: 'दस्तावेज़ जाँच', icon: FaFileContract },
          { step: 4, title: 'Blockchain Verify', hindi: 'ब्लॉकचेन सत्यापन', icon: FaCube },
          { step: 5, title: 'Govt. Approval', hindi: 'सरकारी मंजूरी', icon: FaCheckCircle },
          { step: 6, title: 'Transfer Ownership', hindi: 'स्वामित्व हस्तांतरण', icon: FaExchangeAlt },
          { step: 7, title: 'Blockchain Record', hindi: 'ब्लॉकचेन रिकॉर्ड', icon: FaCube }
        ].map((item, idx) => (
          <div key={idx} className="flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-full bg-blue-600/20 border border-blue-500/30 flex items-center justify-center mb-2">
              <item.icon className="text-blue-400" />
            </div>
            <span className="text-xs text-white font-medium">{item.title}</span>
            <span className="text-xs text-slate-400">{item.hindi}</span>
            {idx < 6 && (
              <div className="hidden md:block absolute transform translate-x-16 text-slate-500">→</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      {/* Header */}
      <header className="bg-slate-800/80 backdrop-blur-sm border-b border-slate-700 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <FaHome className="text-2xl text-blue-400" />
              <div>
                <h1 className="text-xl font-bold text-white">Land Registry Dashboard</h1>
                <p className="text-xs text-slate-400">भूमि पंजीकरण डैशबोर्ड</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm font-medium text-white">{user?.name}</p>
                <p className="text-xs text-slate-400 capitalize">{user?.role?.replace('_', ' ')}</p>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center space-x-2 px-4 py-2 bg-red-600/20 text-red-400 rounded-lg hover:bg-red-600/30 transition-colors border border-red-500/30"
              >
                <FaSignOutAlt />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Process Steps */}
        <ProcessSteps />

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <div className="bg-yellow-500/10 rounded-xl p-4 border border-yellow-500/30">
            <div className="text-2xl font-bold text-yellow-400">{stats.pendingVerification}</div>
            <div className="text-sm text-slate-300">Pending Verification</div>
          </div>
          <div className="bg-blue-500/10 rounded-xl p-4 border border-blue-500/30">
            <div className="text-2xl font-bold text-blue-400">{stats.pendingApproval}</div>
            <div className="text-sm text-slate-300">Pending Approval</div>
          </div>
          <div className="bg-green-500/10 rounded-xl p-4 border border-green-500/30">
            <div className="text-2xl font-bold text-green-400">{stats.approved}</div>
            <div className="text-sm text-slate-300">Approved</div>
          </div>
          <div className="bg-red-500/10 rounded-xl p-4 border border-red-500/30">
            <div className="text-2xl font-bold text-red-400">{stats.rejected}</div>
            <div className="text-sm text-slate-300">Rejected</div>
          </div>
          <div className="bg-purple-500/10 rounded-xl p-4 border border-purple-500/30">
            <div className="text-2xl font-bold text-purple-400">{stats.pendingTransfers}</div>
            <div className="text-sm text-slate-300">Pending Transfers</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex space-x-2 mb-6 overflow-x-auto">
          {[
            { key: 'pending', label: 'Pending Verification', icon: FaSearch },
            { key: 'pending_approval', label: 'Pending Approval', icon: FaFileAlt },
            { key: 'approved', label: 'Approved', icon: FaCheckCircle },
            { key: 'transfers', label: 'Transfer Requests', icon: FaExchangeAlt }
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all whitespace-nowrap ${
                activeTab === tab.key
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-700/50 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <tab.icon />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Content */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400 mx-auto"></div>
            <p className="mt-4 text-slate-400">Loading...</p>
          </div>
        ) : activeTab === 'transfers' ? (
          /* Transfers List */
          <div className="space-y-4">
            {transfers.length === 0 ? (
              <div className="text-center py-12 bg-slate-800/50 rounded-xl border border-slate-700">
                <FaExchangeAlt className="text-4xl text-slate-500 mx-auto mb-4" />
                <p className="text-slate-400">No transfer requests found</p>
              </div>
            ) : (
              transfers.map(transfer => (
                <div key={transfer._id} className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-lg font-semibold text-white">
                        Transfer #{transfer._id?.slice(-8)}
                      </h3>
                      <p className="text-sm text-slate-400 mt-1">
                        From: {transfer.fromOwner?.name || 'N/A'} → To: {transfer.toOwner?.name || 'N/A'}
                      </p>
                      <p className="text-sm text-slate-400">
                        Property: {transfer.property?.surveyNumber || 'N/A'}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className={`px-3 py-1 rounded-full text-xs border ${getStatusBadge(transfer.status)}`}>
                        {transfer.status?.replace('_', ' ')}
                      </span>
                      {transfer.status === 'pending' && (
                        <>
                          <button
                            onClick={() => handleApproveTransfer(transfer._id, 'approve')}
                            className="p-2 bg-green-600/20 text-green-400 rounded-lg hover:bg-green-600/30"
                          >
                            <FaCheckCircle />
                          </button>
                          <button
                            onClick={() => handleApproveTransfer(transfer._id, 'reject')}
                            className="p-2 bg-red-600/20 text-red-400 rounded-lg hover:bg-red-600/30"
                          >
                            <FaTimesCircle />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          /* Properties List */
          <div className="space-y-4">
            {properties.length === 0 ? (
              <div className="text-center py-12 bg-slate-800/50 rounded-xl border border-slate-700">
                <FaHome className="text-4xl text-slate-500 mx-auto mb-4" />
                <p className="text-slate-400">No properties found in this category</p>
              </div>
            ) : (
              properties.map(property => (
                <div key={property._id} className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <h3 className="text-lg font-semibold text-white">
                          {property.surveyNumber || property.propertyId}
                        </h3>
                        <span className={`px-3 py-1 rounded-full text-xs border ${getStatusBadge(property.status)}`}>
                          {property.status?.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-slate-400">Owner: </span>
                          <span className="text-white">{property.owner?.name || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="text-slate-400">Area: </span>
                          <span className="text-white">{property.area} sq.ft</span>
                        </div>
                        <div>
                          <span className="text-slate-400">Location: </span>
                          <span className="text-white">{property.location?.district}, {property.location?.state}</span>
                        </div>
                        <div>
                          <span className="text-slate-400">Type: </span>
                          <span className="text-white capitalize">{property.propertyType}</span>
                        </div>
                      </div>
                      {property.blockchainTxHash && (
                        <div className="mt-2 flex items-center text-xs text-green-400">
                          <FaCube className="mr-1" />
                          Blockchain Verified: {property.blockchainTxHash.slice(0, 20)}...
                        </div>
                      )}
                    </div>
                    <div className="flex items-center space-x-2 ml-4">
                      <button
                        onClick={() => navigate(`/land/property/${property._id}`)}
                        className="p-2 bg-blue-600/20 text-blue-400 rounded-lg hover:bg-blue-600/30"
                        title="View Details"
                      >
                        <FaEye />
                      </button>
                      {(property.status === 'pending_verification' || property.status === 'pending_approval') && (
                        <>
                          <button
                            onClick={() => handleVerifyProperty(property._id, 'approve')}
                            className="p-2 bg-green-600/20 text-green-400 rounded-lg hover:bg-green-600/30"
                            title="Approve"
                          >
                            <FaCheckCircle />
                          </button>
                          <button
                            onClick={() => handleVerifyProperty(property._id, 'reject')}
                            className="p-2 bg-red-600/20 text-red-400 rounded-lg hover:bg-red-600/30"
                            title="Reject"
                          >
                            <FaTimesCircle />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default LandRegistryDashboard;
