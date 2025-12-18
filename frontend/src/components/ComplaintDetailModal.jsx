import { useState, useEffect } from 'react';
import { FaTimes, FaClock, FaUser, FaMapMarkerAlt, FaImage, FaStar } from 'react-icons/fa';
import { complaintService } from '../services/complaintService';
import toast from 'react-hot-toast';

const ComplaintDetailModal = ({ isOpen, onClose, complaintId, onUpdate }) => {
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedback, setFeedback] = useState({ rating: 0, comment: '' });

  useEffect(() => {
    if (isOpen && complaintId) {
      fetchComplaintDetails();
    }
  }, [isOpen, complaintId]);

  const fetchComplaintDetails = async () => {
    setLoading(true);
    try {
      const response = await complaintService.getComplaint(complaintId);
      setComplaint(response.data);
    } catch (error) {
      toast.error('Failed to load complaint details');
    } finally {
      setLoading(false);
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (feedback.rating === 0) {
      toast.error('Please provide a rating');
      return;
    }

    try {
      await complaintService.addFeedback(complaintId, feedback);
      toast.success('Feedback submitted successfully');
      setShowFeedback(false);
      fetchComplaintDetails();
      if (onUpdate) onUpdate();
    } catch (error) {
      toast.error('Failed to submit feedback');
    }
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

  const getPriorityColor = (priority) => {
    const colors = {
      low: 'text-slate-400',
      medium: 'text-yellow-400',
      high: 'text-orange-400',
      critical: 'text-red-400'
    };
    return colors[priority] || colors.medium;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 transition-opacity bg-black bg-opacity-75" onClick={onClose}></div>

        <div className="inline-block w-full max-w-3xl my-8 overflow-hidden text-left align-middle transition-all transform bg-slate-800 border border-slate-700 rounded-lg shadow-xl">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700 bg-slate-900/50">
            <h3 className="text-xl font-semibold text-white">Complaint Details</h3>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-300">
              <FaTimes className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="px-6 py-4 max-h-[70vh] overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center h-40">
                <div className="text-slate-400">Loading...</div>
              </div>
            ) : complaint ? (
              <div className="space-y-6">
                {/* Status and Priority */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <span className="text-lg font-semibold text-white">{complaint.complaintId}</span>
                    <span className={`px-3 py-1 text-sm rounded-full ${getStatusColor(complaint.status)}`}>
                      {complaint.status}
                    </span>
                    <span className={`text-sm font-medium ${getPriorityColor(complaint.priority)}`}>
                      {complaint.priority} priority
                    </span>
                  </div>
                  {complaint.sla?.breached && (
                    <span className="px-3 py-1 text-sm rounded-full bg-red-900/50 text-red-300 border border-red-700">
                      SLA Breached
                    </span>
                  )}
                </div>

                {/* Title and Description */}
                <div>
                  <h4 className="text-lg font-semibold text-white mb-2">{complaint.title}</h4>
                  <p className="text-slate-300">{complaint.description}</p>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-slate-400">Department</p>
                    <p className="font-medium text-white">{complaint.department?.name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Category</p>
                    <p className="font-medium text-white">{complaint.category?.name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Filed On</p>
                    <p className="font-medium text-white">{new Date(complaint.createdAt).toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Last Updated</p>
                    <p className="font-medium text-white">{new Date(complaint.updatedAt).toLocaleString()}</p>
                  </div>
                </div>

                {/* Location */}
                {complaint.location?.address && (
                  <div>
                    <p className="text-sm text-slate-400 flex items-center space-x-1 mb-1">
                      <FaMapMarkerAlt /> <span>Location</span>
                    </p>
                    <p className="font-medium text-white">{complaint.location.address}</p>
                    {complaint.location.landmark && (
                      <p className="text-sm text-slate-400">Near: {complaint.location.landmark}</p>
                    )}
                    {complaint.location.wardNumber && (
                      <p className="text-sm text-slate-400">Ward: {complaint.location.wardNumber}</p>
                    )}
                  </div>
                )}

                {/* Assigned Worker */}
                {complaint.assignedTo && (
                  <div>
                    <p className="text-sm text-slate-400 flex items-center space-x-1 mb-1">
                      <FaUser /> <span>Assigned To</span>
                    </p>
                    <p className="font-medium text-white">{complaint.assignedTo.name}</p>
                    <p className="text-sm text-slate-400">{complaint.assignedTo.phone}</p>
                  </div>
                )}

                {/* Images */}
                {complaint.media && complaint.media.length > 0 && (
                  <div>
                    <p className="text-sm text-slate-400 flex items-center space-x-1 mb-2">
                      <FaImage /> <span>Attachments</span>
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {complaint.media.map((media, idx) => (
                        <img
                          key={idx}
                          src={media.url}
                          alt={`Attachment ${idx + 1}`}
                          className="w-full h-24 object-cover rounded-md border border-slate-600"
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Status History/Timeline */}
                {complaint.updates && complaint.updates.length > 0 && (
                  <div>
                    <p className="text-sm text-slate-400 flex items-center space-x-1 mb-3">
                      <FaClock /> <span>Status Timeline</span>
                    </p>
                    <div className="space-y-3">
                      {complaint.updates.map((update, idx) => (
                        <div key={idx} className="flex items-start space-x-3">
                          <div className="flex-shrink-0 w-2 h-2 mt-2 bg-blue-500 rounded-full"></div>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-white capitalize">{update.status?.replace('_', ' ')}</p>
                            <p className="text-xs text-slate-500">{new Date(update.timestamp).toLocaleString()}</p>
                            {update.comment && (
                              <p className="text-sm text-slate-400 mt-1">{update.comment}</p>
                            )}
                            {update.updatedBy && (
                              <p className="text-xs text-slate-500">By: {update.updatedBy.name || 'System'}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Resolution */}
                {complaint.resolution && complaint.resolution.resolutionNote && (
                  <div className="bg-green-900/30 border border-green-700 rounded-md p-4">
                    <p className="text-sm font-medium text-green-300 mb-1">Resolution</p>
                    <p className="text-sm text-green-200">{complaint.resolution.resolutionNote}</p>
                    {complaint.resolution.resolvedAt && (
                      <p className="text-xs text-green-400 mt-1">
                        Resolved on: {new Date(complaint.resolution.resolvedAt).toLocaleString()}
                      </p>
                    )}
                    {complaint.resolution.resolvedBy && (
                      <p className="text-xs text-green-400">
                        Resolved by: {complaint.resolution.resolvedBy.name || 'Field Worker'}
                      </p>
                    )}
                  </div>
                )}

                {/* Feedback Section */}
                {(complaint.status === 'resolved' || complaint.status === 'closed') && !complaint.feedback && !showFeedback && (
                  <button
                    onClick={() => setShowFeedback(true)}
                    className="w-full px-4 py-2 text-sm font-medium text-blue-300 bg-blue-900/30 border border-blue-700 rounded-md hover:bg-blue-900/50"
                  >
                    Rate This Service
                  </button>
                )}

                {showFeedback && (
                  <div className="bg-slate-900/50 border border-slate-700 rounded-md p-4">
                    <h4 className="text-sm font-medium text-white mb-3">Rate Your Experience</h4>
                    <div className="flex items-center space-x-2 mb-3">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          onClick={() => setFeedback(prev => ({ ...prev, rating: star }))}
                          className="focus:outline-none"
                        >
                          <FaStar
                            className={`w-6 h-6 ${
                              star <= feedback.rating ? 'text-yellow-400' : 'text-slate-600'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <textarea
                      value={feedback.comment}
                      onChange={(e) => setFeedback(prev => ({ ...prev, comment: e.target.value }))}
                      placeholder="Share your feedback (optional)"
                      rows="3"
                      className="w-full px-3 py-2 bg-slate-700 border border-slate-600 text-white placeholder-slate-400 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    />
                    <div className="flex justify-end space-x-2 mt-3">
                      <button
                        onClick={() => setShowFeedback(false)}
                        className="px-3 py-1 text-sm text-slate-400 hover:text-white"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleFeedbackSubmit}
                        className="px-3 py-1 text-sm text-white bg-blue-600 rounded-md hover:bg-blue-700"
                      >
                        Submit Feedback
                      </button>
                    </div>
                  </div>
                )}

                {complaint.feedback && (
                  <div className="bg-yellow-900/30 border border-yellow-700 rounded-md p-4">
                    <p className="text-sm font-medium text-yellow-300 mb-2">Your Feedback</p>
                    <div className="flex items-center space-x-1 mb-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <FaStar
                          key={star}
                          className={`w-4 h-4 ${
                            star <= complaint.feedback.rating ? 'text-yellow-400' : 'text-slate-600'
                          }`}
                        />
                      ))}
                    </div>
                    {complaint.feedback.comment && (
                      <p className="text-sm text-yellow-200 mt-2">{complaint.feedback.comment}</p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center text-slate-400">Complaint not found</div>
            )}
          </div>

          {/* Footer */}
          <div className="flex justify-end px-6 py-4 border-t border-slate-700 bg-slate-900/50">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-300 bg-slate-700 border border-slate-600 rounded-md hover:bg-slate-600"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ComplaintDetailModal;
