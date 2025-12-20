import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { complaintService } from '../services/complaintService';
import LanguageSelector from '../components/LanguageSelector';
import { FaStar } from 'react-icons/fa';

const PublicTracker = () => {
  const { t } = useTranslation();
  const { complaintId: urlComplaintId } = useParams();
  const navigate = useNavigate();
  const [complaintId, setComplaintId] = useState(urlComplaintId || '');
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedback, setFeedback] = useState({ rating: 0, comment: '' });
  const [feedbackLoading, setFeedbackLoading] = useState(false);

  useEffect(() => {
    if (urlComplaintId) {
      fetchComplaint(urlComplaintId);
    }
  }, [urlComplaintId]);

  const fetchComplaint = async (id) => {
    setLoading(true);
    setError(null);
    try {
      const response = await complaintService.trackComplaint(id);
      setComplaint(response.data);
    } catch (err) {
      setError(err.response?.data?.message || t('tracker.notFoundDesc'));
      setComplaint(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (complaintId.trim()) {
      navigate(`/track/${complaintId.trim()}`);
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (feedback.rating === 0) {
      alert('Please provide a rating');
      return;
    }

    setFeedbackLoading(true);
    try {
      await complaintService.addPublicFeedback(complaint._id, feedback);
      alert('Thank you for your feedback! 🙏');
      setShowFeedback(false);
      setFeedback({ rating: 0, comment: '' });
      // Refresh complaint data
      fetchComplaint(urlComplaintId);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit feedback. Please try again.');
    } finally {
      setFeedbackLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-900/50 text-yellow-300 border-yellow-700',
      assigned: 'bg-blue-900/50 text-blue-300 border-blue-700',
      in_progress: 'bg-purple-900/50 text-purple-300 border-purple-700',
      resolved: 'bg-green-900/50 text-green-300 border-green-700',
      closed: 'bg-slate-700 text-slate-300 border-slate-600',
      rejected: 'bg-red-900/50 text-red-300 border-red-700'
    };
    return colors[status] || colors.pending;
  };

  const getStatusIcon = (status) => {
    const icons = {
      pending: '⏳',
      assigned: '👤',
      in_progress: '🔧',
      resolved: '✅',
      closed: '📋',
      rejected: '❌'
    };
    return icons[status] || '📝';
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 py-12 px-4 sm:px-6 lg:px-8">
      {/* Top Navigation */}
      <div className="max-w-4xl mx-auto mb-6 flex justify-between items-center">
        <Link to="/" className="text-slate-400 hover:text-white flex items-center gap-2">
          ← {t('footer.fileComplaint')}
        </Link>
        <LanguageSelector variant="compact" />
      </div>

      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">
            🔍 {t('tracker.title')}
          </h1>
          <p className="text-lg text-slate-300">
            {t('tracker.subtitle')}
          </p>
        </div>

        {/* Search Form */}
        <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 shadow-lg rounded-lg p-6 mb-8">
          <form onSubmit={handleSearch} className="flex gap-4">
            <input
              type="text"
              value={complaintId}
              onChange={(e) => setComplaintId(e.target.value)}
              placeholder={t('tracker.placeholder')}
              className="flex-1 px-4 py-3 bg-slate-700 border border-slate-600 text-white placeholder-slate-400 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg"
              required
            />
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? t('tracker.searching') : t('tracker.search')}
            </button>
          </form>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-8 bg-red-900/50 border-l-4 border-red-500 p-4 rounded-lg">
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <svg className="h-6 w-6 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <p className="ml-3 text-red-300">{error}</p>
            </div>
          </div>
        )}

        {/* Complaint Details */}
        {complaint && (
          <div className="space-y-6">
            {/* Status Card */}
            <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 shadow-xl rounded-lg overflow-hidden">
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-4">
                <h2 className="text-2xl font-bold text-white">
                  {complaint.complaintId}
                </h2>
              </div>
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-xl font-semibold text-white mb-2">
                      {complaint.title}
                    </h3>
                    <p className="text-slate-300">{complaint.description}</p>
                  </div>
                  <div className={`px-6 py-3 rounded-full border-2 ${getStatusColor(complaint.status)}`}>
                    <span className="text-2xl mr-2">{getStatusIcon(complaint.status)}</span>
                    <span className="font-semibold text-lg capitalize">
                      {complaint.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>

                {/* Info Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-700 pt-4">
                  <div>
                    <p className="text-sm text-slate-400">{t('tracker.department')}</p>
                    <p className="font-semibold text-white">
                      {complaint.department?.name || 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">{t('complaint.category')}</p>
                    <p className="font-semibold text-white">
                      {complaint.category?.name || 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">{t('complaint.priority')}</p>
                    <p className="font-semibold text-white">
                      {complaint.priority}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">{t('tracker.createdAt')}</p>
                    <p className="font-semibold text-white">
                      {formatDate(complaint.createdAt)}
                    </p>
                  </div>
                  {complaint.location && (
                    <div className="md:col-span-2">
                      <p className="text-sm text-slate-400">{t('complaint.location')}</p>
                      <p className="font-semibold text-white">
                        {complaint.location.address}
                        {complaint.location.area && `, ${complaint.location.area}`}
                        {complaint.location.city && `, ${complaint.location.city}`}
                      </p>
                    </div>
                  )}
                  {/* Assigned Worker Info */}
                  {complaint.assignedTo && (
                    <div className="md:col-span-2 bg-blue-900/30 border border-blue-700 rounded-lg p-3">
                      <p className="text-sm text-blue-300">👷 Assigned Field Worker</p>
                      <p className="font-semibold text-white">
                        {complaint.assignedTo.name}
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        A field worker is actively working on your complaint
                      </p>
                    </div>
                  )}
                </div>

                {/* Blockchain Verification */}
                {(complaint.blockchainHash || complaint.blockchain?.dataHash || complaint.blockchainDataHash) && (
                  <div className={`mt-6 ${complaint.blockchainHash ? 'bg-green-900/50 border-green-500' : 'bg-blue-900/50 border-blue-500'} border-2 rounded-lg p-4`}>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                      <span className="text-2xl">🔗</span>
                      <div className="flex-1">
                        {complaint.blockchainHash ? (
                          <>
                            <p className="font-semibold text-green-300 mb-1">
                              {t('hero.blockchainVerified')} ✅
                            </p>
                            <p className="text-sm text-green-400 mb-2">
                              {t('complaint.blockchainNote')}
                            </p>
                            <p className="text-xs text-slate-400 break-all">
                              TX: {complaint.blockchainHash.substring(0, 20)}...{complaint.blockchainHash.substring(complaint.blockchainHash.length - 8)}
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="font-semibold text-blue-300 mb-1">
                              🛡️ Data Integrity Verified
                            </p>
                            <p className="text-sm text-blue-400 mb-2">
                              Your complaint data is cryptographically secured and tamper-proof
                            </p>
                            <p className="text-xs text-slate-400 break-all">
                              Hash: {(complaint.blockchain?.dataHash || complaint.blockchainDataHash)?.substring(0, 20)}...
                            </p>
                          </>
                        )}
                      </div>
                      {complaint.blockchainHash && (
                        <a
                          href={`https://sepolia.etherscan.io/tx/${complaint.blockchainHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-semibold whitespace-nowrap"
                        >
                          View on Etherscan →
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Status Timeline */}
            {complaint.updates && complaint.updates.length > 0 && (
              <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 shadow-lg rounded-lg p-6">
                <h3 className="text-xl font-semibold text-white mb-4">
                  📅 {t('tracker.timeline')}
                </h3>
                <div className="space-y-4">
                  {complaint.updates.map((update, index) => (
                    <div key={index} className="flex items-start">
                      <div className="flex-shrink-0 mr-4">
                        <div className={`w-10 h-10 rounded-full ${getStatusColor(update.status)} flex items-center justify-center text-xl`}>
                          {getStatusIcon(update.status)}
                        </div>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <p className="font-semibold text-white capitalize">
                            {update.status.replace('_', ' ')}
                          </p>
                          <p className="text-sm text-slate-400">
                            {formatDate(update.timestamp)}
                          </p>
                        </div>
                        {update.comment && (
                          <p className="text-slate-300 mt-1">{update.comment}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Images */}
            {complaint.media && complaint.media.length > 0 && (
              <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 shadow-lg rounded-lg p-6">
                <h3 className="text-xl font-semibold text-white mb-4">
                  📷 {t('complaint.attachments')}
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {complaint.media.map((item, index) => (
                    <img
                      key={index}
                      src={item.url}
                      alt={`Evidence ${index + 1}`}
                      className="w-full h-48 object-cover rounded-lg hover:scale-105 transition-transform cursor-pointer border border-slate-600"
                      onClick={() => window.open(item.url, '_blank')}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Resolution */}
            {complaint.resolution && complaint.resolution.resolutionNote && (
              <div className="bg-green-900/50 border-2 border-green-500 shadow-lg rounded-lg p-6">
                <h3 className="text-xl font-semibold text-green-300 mb-4">
                  ✅ {t('dashboard.resolved')}
                </h3>
                <p className="text-slate-200 mb-2">{complaint.resolution.resolutionNote}</p>
                <p className="text-sm text-slate-400">
                  {t('tracker.lastUpdated')}: {formatDate(complaint.resolution.resolvedAt)}
                </p>
              </div>
            )}

            {/* Feedback Section */}
            {(complaint.status === 'resolved' || complaint.status === 'closed') && !complaint.feedback?.rating && !showFeedback && (
              <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 shadow-lg rounded-lg p-6 text-center">
                <h3 className="text-xl font-semibold text-white mb-2">
                  🎉 Your issue has been resolved!
                </h3>
                <p className="text-slate-300 mb-4">
                  Please share your feedback to help us improve our services.
                </p>
                <button
                  onClick={() => setShowFeedback(true)}
                  className="px-6 py-3 bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-lg font-semibold hover:from-yellow-600 hover:to-orange-600 transition-all transform hover:scale-105 shadow-lg"
                >
                  ⭐ Rate This Service
                </button>
              </div>
            )}

            {/* Feedback Form */}
            {showFeedback && (
              <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 shadow-lg rounded-lg p-6">
                <h3 className="text-xl font-semibold text-white mb-4">
                  ⭐ Rate Your Experience
                </h3>
                <form onSubmit={handleFeedbackSubmit}>
                  <div className="mb-4">
                    <p className="text-slate-300 mb-3">How would you rate our service?</p>
                    <div className="flex items-center justify-center space-x-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setFeedback(prev => ({ ...prev, rating: star }))}
                          className="focus:outline-none transform hover:scale-110 transition-transform"
                        >
                          <FaStar
                            className={`w-10 h-10 ${
                              star <= feedback.rating ? 'text-yellow-400' : 'text-slate-600'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <p className="text-center text-sm text-slate-400 mt-2">
                      {feedback.rating === 0 && 'Click to rate'}
                      {feedback.rating === 1 && '😞 Very Poor'}
                      {feedback.rating === 2 && '😐 Poor'}
                      {feedback.rating === 3 && '🙂 Average'}
                      {feedback.rating === 4 && '😊 Good'}
                      {feedback.rating === 5 && '🤩 Excellent!'}
                    </p>
                  </div>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Your feedback (optional)
                    </label>
                    <textarea
                      value={feedback.comment}
                      onChange={(e) => setFeedback(prev => ({ ...prev, comment: e.target.value }))}
                      placeholder="Tell us about your experience..."
                      rows="3"
                      className="w-full px-4 py-2 bg-slate-700 border border-slate-600 text-white placeholder-slate-400 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div className="flex gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        setShowFeedback(false);
                        setFeedback({ rating: 0, comment: '' });
                      }}
                      className="flex-1 px-4 py-2 border border-slate-600 text-slate-300 rounded-lg hover:bg-slate-700 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={feedbackLoading || feedback.rating === 0}
                      className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {feedbackLoading ? 'Submitting...' : 'Submit Feedback'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Display existing feedback */}
            {complaint.feedback?.rating && (
              <div className="bg-yellow-900/30 border-2 border-yellow-600 shadow-lg rounded-lg p-6">
                <h3 className="text-xl font-semibold text-yellow-300 mb-4">
                  ✅ Your Feedback
                </h3>
                <div className="flex items-center justify-center space-x-1 mb-3">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <FaStar
                      key={star}
                      className={`w-6 h-6 ${
                        star <= complaint.feedback.rating ? 'text-yellow-400' : 'text-slate-600'
                      }`}
                    />
                  ))}
                </div>
                {complaint.feedback.comment && (
                  <p className="text-slate-200 text-center italic">"{complaint.feedback.comment}"</p>
                )}
                <p className="text-sm text-yellow-400 text-center mt-3">
                  Thank you for your valuable feedback! 🙏
                </p>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 text-center">
          <p className="text-slate-300 mb-2">
            {t('cta.fileComplaint')}?{' '}
            <a href="/complaint" className="text-blue-400 hover:underline font-semibold">
              {t('footer.fileComplaint')}
            </a>
          </p>
          <p className="text-sm text-slate-400">
            {t('footer.contact')}: support@citysamadhan.in
          </p>
        </div>
      </div>
    </div>
  );
};

export default PublicTracker;
