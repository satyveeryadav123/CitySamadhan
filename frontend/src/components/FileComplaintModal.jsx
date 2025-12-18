import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { FaTimes, FaUpload, FaMapMarkerAlt } from 'react-icons/fa';
import { categoryService } from '../services/categoryService';
import { departmentService } from '../services/departmentService';
import { complaintService } from '../services/complaintService';
import toast from 'react-hot-toast';

const FileComplaintModal = ({ isOpen, onClose, onSuccess }) => {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    departmentId: '',
    priority: 'P3',
    location: {
      address: '',
      landmark: '',
      wardNumber: '',
      coordinates: { latitude: 0, longitude: 0 }
    }
  });

  const [departments, setDepartments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [allCategories, setAllCategories] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetchingLocation, setFetchingLocation] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchDepartments();
      fetchCategories();
    }
  }, [isOpen]);

  useEffect(() => {
    if (formData.departmentId) {
      const filtered = allCategories.filter(
        cat => cat.department?._id === formData.departmentId || cat.department === formData.departmentId
      );
      setCategories(filtered);
      // Reset category if it doesn't belong to selected department
      if (formData.category && !filtered.find(c => c._id === formData.category)) {
        setFormData(prev => ({ ...prev, category: '' }));
      }
    } else {
      setCategories(allCategories);
    }
  }, [formData.departmentId, allCategories]);

  const fetchDepartments = async () => {
    try {
      const response = await departmentService.getDepartments();
      setDepartments(response.data || []);
    } catch (error) {
      toast.error('Failed to load departments');
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await categoryService.getCategories();
      setAllCategories(response.data || []);
      setCategories(response.data || []);
    } catch (error) {
      toast.error('Failed to load categories');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: { ...prev[parent], [child]: value }
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image size should be less than 5MB');
        return;
      }
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const getCurrentLocation = () => {
    setFetchingLocation(true);
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setFormData(prev => ({
            ...prev,
            location: {
              ...prev.location,
              coordinates: {
                latitude: position.coords.latitude,
                longitude: position.coords.longitude
              }
            }
          }));
          toast.success('Location captured');
          setFetchingLocation(false);
        },
        (error) => {
          toast.error('Unable to get location: ' + error.message);
          setFetchingLocation(false);
        }
      );
    } else {
      toast.error('Geolocation is not supported');
      setFetchingLocation(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.title || !formData.description || !formData.category || !formData.departmentId) {
      toast.error(t('common.pleaseFillRequiredFields'));
      return;
    }

    setLoading(true);
    try {
      let imageUrl = null;
      
      // Upload image first if provided
      if (imageFile) {
        const uploadResponse = await complaintService.uploadImage(imageFile);
        imageUrl = uploadResponse.data?.url;
      }

      // Create complaint
      const complaintData = {
        ...formData,
        media: imageUrl ? [{ url: imageUrl, type: 'image' }] : []
      };

      const response = await complaintService.createComplaint(complaintData);
      toast.success('Complaint filed successfully!');
      onSuccess(response.data);
      handleClose();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to file complaint');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      title: '',
      description: '',
      category: '',
      departmentId: '',
      priority: 'P3',
      location: {
        address: '',
        landmark: '',
        wardNumber: '',
        coordinates: { latitude: 0, longitude: 0 }
      }
    });
    setImageFile(null);
    setImagePreview(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 transition-opacity bg-black bg-opacity-75" onClick={handleClose}></div>

        <div className="inline-block w-full max-w-2xl my-8 overflow-hidden text-left align-middle transition-all transform bg-slate-800 border border-slate-700 rounded-lg shadow-xl">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700">
            <h3 className="text-xl font-semibold text-white">{t('complaint.fileNewComplaint')}</h3>
            <button onClick={handleClose} className="text-slate-400 hover:text-slate-200">
              <FaTimes className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <form onSubmit={handleSubmit} className="px-6 py-4 max-h-[70vh] overflow-y-auto">
            <div className="space-y-4">
              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-slate-300">
                  {t('complaint.complaintTitle')} *
                </label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  required
                  className="mt-1 block w-full px-3 py-2 bg-slate-700 border border-slate-600 text-white placeholder-slate-400 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder={t('complaint.briefTitle')}
                />
              </div>

              {/* Department */}
              <div>
                <label className="block text-sm font-medium text-slate-300">
                  {t('complaint.department')} *
                </label>
                <select
                  name="departmentId"
                  value={formData.departmentId}
                  onChange={handleChange}
                  required
                  className="mt-1 block w-full px-3 py-2 bg-slate-700 border border-slate-600 text-white rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">{t('complaint.selectDepartment')}</option>
                  {departments.map(dept => (
                    <option key={dept._id} value={dept._id}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm font-medium text-slate-300">
                  {t('complaint.category')} *
                </label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  required
                  disabled={!formData.departmentId}
                  className="mt-1 block w-full px-3 py-2 bg-slate-700 border border-slate-600 text-white rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:bg-slate-800 disabled:cursor-not-allowed"
                >
                  <option value="">{t('complaint.selectCategory')}</option>
                  {categories.map(cat => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-slate-300">
                  {t('complaint.description')} *
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  required
                  rows="4"
                  className="mt-1 block w-full px-3 py-2 bg-slate-700 border border-slate-600 text-white placeholder-slate-400 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder={t('complaint.describeDetail')}
                />
              </div>

              {/* Priority */}
              <div>
                <label className="block text-sm font-medium text-slate-300">
                  {t('complaint.priority')}
                </label>
                <select
                  name="priority"
                  value={formData.priority}
                  onChange={handleChange}
                  className="mt-1 block w-full px-3 py-2 bg-slate-700 border border-slate-600 text-white rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="P4">{t('complaint.low')} (P4)</option>
                  <option value="P3">{t('complaint.medium')} (P3)</option>
                  <option value="P2">{t('complaint.high')} (P2)</option>
                  <option value="P1">{t('complaint.critical')} (P1)</option>
                </select>
              </div>

              {/* Location */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-medium text-slate-300">
                    {t('complaint.location')}
                  </label>
                  <button
                    type="button"
                    onClick={getCurrentLocation}
                    disabled={fetchingLocation}
                    className="text-sm text-blue-400 hover:text-blue-300 flex items-center space-x-1"
                  >
                    <FaMapMarkerAlt />
                    <span>{fetchingLocation ? t('complaint.gettingLocation') : t('complaint.useCurrentLocation')}</span>
                  </button>
                </div>

                <input
                  type="text"
                  name="location.address"
                  value={formData.location.address}
                  onChange={handleChange}
                  className="mt-1 block w-full px-3 py-2 bg-slate-700 border border-slate-600 text-white placeholder-slate-400 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder={t('complaint.completeAddress')}
                />

                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    name="location.landmark"
                    value={formData.location.landmark}
                    onChange={handleChange}
                    className="block w-full px-3 py-2 bg-slate-700 border border-slate-600 text-white placeholder-slate-400 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    placeholder={t('complaint.nearbyLandmark')}
                  />
                  <input
                    type="text"
                    name="location.wardNumber"
                    value={formData.location.wardNumber}
                    onChange={handleChange}
                    className="block w-full px-3 py-2 bg-slate-700 border border-slate-600 text-white placeholder-slate-400 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    placeholder={t('complaint.wardPlaceholder')}
                  />
                </div>
              </div>

              {/* Image Upload */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  {t('complaint.uploadImage')} ({t('common.optional')})
                </label>
                <div className="flex items-center space-x-4">
                  <label className="flex items-center space-x-2 px-4 py-2 border border-slate-600 text-slate-300 rounded-md cursor-pointer hover:bg-slate-700">
                    <FaUpload />
                    <span className="text-sm">{t('complaint.uploadImage')}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="hidden"
                    />
                  </label>
                  {imageFile && (
                    <span className="text-sm text-slate-400">{imageFile.name}</span>
                  )}
                </div>
                {imagePreview && (
                  <div className="mt-3">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="h-32 w-auto rounded-md border border-slate-600"
                    />
                  </div>
                )}
              </div>
            </div>
          </form>

          {/* Footer */}
          <div className="flex justify-end space-x-3 px-6 py-4 border-t border-slate-700 bg-slate-900/50">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-sm font-medium text-slate-300 bg-slate-700 border border-slate-600 rounded-md hover:bg-slate-600"
            >
              {t('modal.cancel')}
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? t('complaint.submitting') : t('complaint.submitComplaint')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FileComplaintModal;
