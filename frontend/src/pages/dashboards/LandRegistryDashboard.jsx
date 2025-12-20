import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../store/authStore';
import { useNavigate, Link } from 'react-router-dom';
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
  FaFileContract,
  FaArrowLeft
} from 'react-icons/fa';

const LandRegistryDashboard = () => {
  const { t } = useTranslation();
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('pending');
  const [properties, setProperties] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [stats, setStats] = useState({
    pendingVerification: 0,
    underVerification: 0,
    verified: 0,
    rejected: 0,
    pendingTransfers: 0
  });

  // Role-based permissions
  const getRoleInfo = () => {
    const roleMap = {
      'surveyor': { name: 'Surveyor', hindi: 'सर्वेक्षक', verifies: 'Survey Verification', order: 1 },
      'tehsildar': { name: 'Tehsildar', hindi: 'तहसीलदार', verifies: 'Title Verification', order: 2 },
      'sub_registrar': { name: 'Sub Registrar', hindi: 'उप-पंजीयक', verifies: 'Document Verification', order: 3 },
      'land_registry': { name: 'Land Officer', hindi: 'भूमि अधिकारी', verifies: 'Final Approval', order: 4 },
      'admin': { name: 'Admin', hindi: 'व्यवस्थापक', verifies: 'All Verifications', order: 5 },
      'super_admin': { name: 'Super Admin', hindi: 'सुपर व्यवस्थापक', verifies: 'All Verifications', order: 5 }
    };
    return roleMap[user?.role] || { name: 'Official', hindi: 'अधिकारी', verifies: 'Verification', order: 0 };
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch all properties (backend will filter based on role)
      const { data } = await api.get('/land/properties');
      const allProperties = data.data?.properties || [];
      
      // Filter based on active tab - use correct status values
      let filteredProperties = [];
      if (activeTab === 'pending') {
        filteredProperties = allProperties.filter(p => 
          p.status === 'submitted' || p.status === 'draft' || p.status === 'under_verification'
        );
      } else if (activeTab === 'verified') {
        filteredProperties = allProperties.filter(p => p.status === 'verified');
      } else if (activeTab === 'rejected') {
        filteredProperties = allProperties.filter(p => p.status === 'rejected');
      } else {
        filteredProperties = allProperties;
      }
      
      setProperties(filteredProperties);

      // Fetch transfers
      try {
        const transfersRes = await api.get('/land/transfers');
        setTransfers(transfersRes.data.data?.transfers || []);
      } catch (e) {
        console.log('No transfers or error:', e.message);
        setTransfers([]);
      }

      // Calculate stats from all properties
      setStats({
        pendingVerification: allProperties.filter(p => p.status === 'submitted' || p.status === 'draft').length,
        underVerification: allProperties.filter(p => p.status === 'under_verification').length,
        verified: allProperties.filter(p => p.status === 'verified').length,
        rejected: allProperties.filter(p => p.status === 'rejected').length,
        pendingTransfers: 0
      });
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to fetch properties');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const openVerifyModal = (property) => {
    setSelectedProperty(property);
    setRemarks('');
    setShowVerifyModal(true);
  };

  const handleVerifyProperty = async (approved) => {
    if (!selectedProperty) return;
    
    try {
      const response = await api.put(`/land/properties/${selectedProperty._id}/verify`, { 
        approved,
        remarks: remarks || (approved ? 'Verified by ' + getRoleInfo().name : 'Rejected by ' + getRoleInfo().name)
      });
      
      if (response.data.success) {
        toast.success(`Property ${approved ? 'verified' : 'rejected'} successfully by ${getRoleInfo().name}`);
        setShowVerifyModal(false);
        setSelectedProperty(null);
        fetchData();
      } else {
        toast.error(response.data.message || 'Action failed');
      }
    } catch (error) {
      console.error('Verify error:', error);
      toast.error(error.response?.data?.message || 'Action failed. Please try again.');
    }
  };

  const handleApproveTransfer = async (transferId, action) => {
    try {
      await api.put(`/land/transfers/${transferId}/approve`, { action });
      toast.success(`Transfer ${action}d successfully`);
      fetchData();
    } catch (error) {
      toast.error('Action failed');
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      draft: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
      submitted: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
      under_verification: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      verified: 'bg-green-500/20 text-green-400 border-green-500/30',
      rejected: 'bg-red-500/20 text-red-400 border-red-500/30',
      pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
      completed: 'bg-green-500/20 text-green-400 border-green-500/30'
    };
    return badges[status] || 'bg-gray-500/20 text-gray-400';
  };

  const getVerificationProgress = (property) => {
    const vs = property.verificationStatus || {};
    const steps = [
      { key: 'surveyVerified', label: 'Survey', role: 'Surveyor' },
      { key: 'documentsVerified', label: 'Documents', role: 'Sub Registrar' },
      { key: 'titleVerified', label: 'Title', role: 'Tehsildar' }
    ];
    return steps.map(s => ({ ...s, done: vs[s.key] || false }));
  };

  // Process Steps Component
  const ProcessSteps = () => (
    <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700 mb-6">
      <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
        <FaClipboardList className="mr-2 text-blue-400" />
        Your Role: {getRoleInfo().name} ({getRoleInfo().hindi}) - {getRoleInfo().verifies}
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { step: 1, title: 'Surveyor', hindi: 'सर्वेक्षक', desc: 'Survey Verification', role: 'surveyor' },
          { step: 2, title: 'Tehsildar', hindi: 'तहसीलदार', desc: 'Title Verification', role: 'tehsildar' },
          { step: 3, title: 'Sub Registrar', hindi: 'उप-पंजीयक', desc: 'Document Check', role: 'sub_registrar' },
          { step: 4, title: 'Land Officer', hindi: 'भूमि अधिकारी', desc: 'Final + Blockchain', role: 'land_registry' }
        ].map((item, idx) => (
          <div key={idx} className={`flex flex-col items-center text-center p-4 rounded-lg ${
            user?.role === item.role ? 'bg-blue-600/30 border-2 border-blue-500' : 'bg-slate-700/30'
          }`}>
            <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-2 ${
              user?.role === item.role ? 'bg-blue-600 text-white' : 'bg-slate-600/50 text-slate-400'
            }`}>
              {item.step}
            </div>
            <span className="text-sm text-white font-medium">{item.title}</span>
            <span className="text-xs text-slate-400">{item.hindi}</span>
            <span className="text-xs text-blue-400 mt-1">{item.desc}</span>
            {user?.role === item.role && (
              <span className="text-xs text-green-400 mt-1">← You are here</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  // Verification Modal
  const VerifyModal = () => {
    if (!showVerifyModal || !selectedProperty) return null;
    
    const progress = getVerificationProgress(selectedProperty);
    
    return (
      <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
        <div className="bg-slate-800 rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-slate-700">
          <h2 className="text-xl font-bold text-white mb-4">Verify Property</h2>
          
          {/* Property Info */}
          <div className="bg-slate-700/50 rounded-lg p-4 mb-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-slate-400">Property ID:</span>
                <p className="text-white font-medium">{selectedProperty.propertyId}</p>
              </div>
              <div>
                <span className="text-slate-400">Survey Number:</span>
                <p className="text-white font-medium">{selectedProperty.surveyNumber}</p>
              </div>
              <div>
                <span className="text-slate-400">Location:</span>
                <p className="text-white">{selectedProperty.location?.district}, {selectedProperty.location?.state}</p>
              </div>
              <div>
                <span className="text-slate-400">Area:</span>
                <p className="text-white">{selectedProperty.area?.value} {selectedProperty.area?.unit}</p>
              </div>
            </div>
          </div>
          
          {/* Verification Progress */}
          <div className="mb-4">
            <h3 className="text-sm font-medium text-slate-300 mb-2">Verification Progress:</h3>
            <div className="flex space-x-4">
              {progress.map((step, idx) => (
                <div key={idx} className="flex items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs ${
                    step.done ? 'bg-green-600 text-white' : 'bg-slate-600 text-slate-400'
                  }`}>
                    {step.done ? '✓' : idx + 1}
                  </div>
                  <span className={`ml-2 text-xs ${step.done ? 'text-green-400' : 'text-slate-400'}`}>
                    {step.label}
                  </span>
                  {idx < progress.length - 1 && <span className="mx-2 text-slate-500">→</span>}
                </div>
              ))}
            </div>
          </div>
          
          {/* Remarks */}
          <div className="mb-4">
            <label className="block text-sm text-slate-300 mb-2">Remarks (Optional)</label>
            <textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
              rows="3"
              placeholder="Add verification remarks..."
            />
          </div>
          
          {/* Action Buttons */}
          <div className="flex space-x-4">
            <button
              onClick={() => handleVerifyProperty(true)}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-medium flex items-center justify-center"
            >
              <FaCheckCircle className="mr-2" />
              Verify as {getRoleInfo().name}
            </button>
            <button
              onClick={() => handleVerifyProperty(false)}
              className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg font-medium flex items-center justify-center"
            >
              <FaTimesCircle className="mr-2" />
              Reject
            </button>
          </div>
          
          <button
            onClick={() => setShowVerifyModal(false)}
            className="mt-4 w-full bg-slate-700 hover:bg-slate-600 text-white py-2 rounded-lg"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      {/* Verification Modal */}
      <VerifyModal />
      
      {/* Header */}
      <header className="bg-slate-800/80 backdrop-blur-sm border-b border-slate-700 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <Link to="/land" className="text-slate-400 hover:text-white">
                <FaArrowLeft />
              </Link>
              <FaHome className="text-2xl text-blue-400" />
              <div>
                <h1 className="text-xl font-bold text-white">Land Registry Dashboard</h1>
                <p className="text-xs text-slate-400">भूमि पंजीकरण डैशबोर्ड - {getRoleInfo().name}</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm font-medium text-white">{user?.name}</p>
                <p className="text-xs text-blue-400 capitalize">{getRoleInfo().name} ({getRoleInfo().hindi})</p>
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
            <div className="text-sm text-slate-300">Pending</div>
            <div className="text-xs text-slate-400">सत्यापन हेतु</div>
          </div>
          <div className="bg-blue-500/10 rounded-xl p-4 border border-blue-500/30">
            <div className="text-2xl font-bold text-blue-400">{stats.underVerification}</div>
            <div className="text-sm text-slate-300">Under Review</div>
            <div className="text-xs text-slate-400">समीक्षाधीन</div>
          </div>
          <div className="bg-green-500/10 rounded-xl p-4 border border-green-500/30">
            <div className="text-2xl font-bold text-green-400">{stats.verified}</div>
            <div className="text-sm text-slate-300">Verified</div>
            <div className="text-xs text-slate-400">सत्यापित</div>
          </div>
          <div className="bg-red-500/10 rounded-xl p-4 border border-red-500/30">
            <div className="text-2xl font-bold text-red-400">{stats.rejected}</div>
            <div className="text-sm text-slate-300">Rejected</div>
            <div className="text-xs text-slate-400">अस्वीकृत</div>
          </div>
          <div className="bg-purple-500/10 rounded-xl p-4 border border-purple-500/30">
            <div className="text-2xl font-bold text-purple-400">{transfers.length}</div>
            <div className="text-sm text-slate-300">Transfers</div>
            <div className="text-xs text-slate-400">स्थानांतरण</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex space-x-2 mb-6 overflow-x-auto">
          {[
            { key: 'pending', label: 'Pending Verification', hindi: 'सत्यापन हेतु', icon: FaSearch },
            { key: 'verified', label: 'Verified', hindi: 'सत्यापित', icon: FaCheckCircle },
            { key: 'rejected', label: 'Rejected', hindi: 'अस्वीकृत', icon: FaTimesCircle },
            { key: 'transfers', label: 'Transfers', hindi: 'स्थानांतरण', icon: FaExchangeAlt }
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
              <span className="text-xs opacity-70">({tab.hindi})</span>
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
                <p className="text-xs text-slate-500 mt-1">इस श्रेणी में कोई संपत्ति नहीं मिली</p>
              </div>
            ) : (
              properties.map(property => {
                const progress = getVerificationProgress(property);
                return (
                  <div key={property._id} className="bg-slate-800/50 rounded-xl p-6 border border-slate-700 hover:border-blue-500/50 transition-colors">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="text-lg font-semibold text-white">
                            {property.propertyId || property.surveyNumber}
                          </h3>
                          <span className={`px-3 py-1 rounded-full text-xs border ${getStatusBadge(property.status)}`}>
                            {property.status?.replace('_', ' ').toUpperCase()}
                          </span>
                        </div>
                        
                        {/* Property Details */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-3">
                          <div>
                            <span className="text-slate-400">Survey No: </span>
                            <span className="text-white">{property.surveyNumber || 'N/A'}</span>
                          </div>
                          <div>
                            <span className="text-slate-400">Area: </span>
                            <span className="text-white">{property.area?.value || 0} {property.area?.unit || 'sq_ft'}</span>
                          </div>
                          <div>
                            <span className="text-slate-400">Location: </span>
                            <span className="text-white">{property.location?.district}, {property.location?.state}</span>
                          </div>
                          <div>
                            <span className="text-slate-400">Type: </span>
                            <span className="text-white capitalize">{property.propertyType || 'N/A'}</span>
                          </div>
                        </div>
                        
                        {/* Verification Progress Bar */}
                        <div className="flex items-center space-x-2 mt-3">
                          <span className="text-xs text-slate-400">Verification:</span>
                          {progress.map((step, idx) => (
                            <div key={idx} className="flex items-center">
                              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                                step.done ? 'bg-green-600 text-white' : 'bg-slate-600 text-slate-400'
                              }`}>
                                {step.done ? '✓' : idx + 1}
                              </div>
                              <span className={`ml-1 text-xs ${step.done ? 'text-green-400' : 'text-slate-500'}`}>
                                {step.label}
                              </span>
                              {idx < progress.length - 1 && <span className="mx-1 text-slate-600">→</span>}
                            </div>
                          ))}
                        </div>
                        
                        {property.blockchain?.verified && (
                          <div className="mt-2 flex items-center text-xs text-green-400">
                            <FaCube className="mr-1" />
                            Blockchain Verified ✓
                          </div>
                        )}
                      </div>
                      
                      {/* Action Buttons */}
                      <div className="flex items-center space-x-2 ml-4">
                        <button
                          onClick={() => navigate(`/land/property/${property._id}`)}
                          className="p-2 bg-blue-600/20 text-blue-400 rounded-lg hover:bg-blue-600/30"
                          title="View Details"
                        >
                          <FaEye />
                        </button>
                        {(property.status === 'submitted' || property.status === 'under_verification') && (
                          <button
                            onClick={() => openVerifyModal(property)}
                            className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium flex items-center"
                          >
                            <FaCheckCircle className="mr-1" />
                            Verify
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default LandRegistryDashboard;
