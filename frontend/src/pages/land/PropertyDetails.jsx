import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeftIcon,
  BuildingOfficeIcon,
  MapPinIcon,
  CheckBadgeIcon,
  ClockIcon,
  DocumentTextIcon,
  CubeTransparentIcon,
  UserIcon,
  CalendarIcon,
  CurrencyRupeeIcon,
  HomeIcon,
  BriefcaseIcon,
  BuildingLibraryIcon
} from '@heroicons/react/24/outline';
import { getPropertyById } from '../../services/landService';

export default function PropertyDetails() {
  const { id } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (id) {
      fetchPropertyDetails();
    } else {
      setError('No property ID provided');
      setLoading(false);
    }
  }, [id]);

  const fetchPropertyDetails = async () => {
    try {
      setLoading(true);
      setError('');
      console.log('Fetching property with ID:', id);
      
      const response = await getPropertyById(id);
      
      console.log('Property response:', response);
      
      if (response && response.success) {
        // Handle different response formats
        const propertyData = response.data?.property || response.data || response.property;
        console.log('Property data:', propertyData);
        if (propertyData) {
          setProperty(propertyData);
        } else {
          setError('Property data not found in response');
        }
      } else {
        setError(response?.message || 'Property not found');
      }
    } catch (err) {
      console.error('Error fetching property:', err);
      const errorMessage = err.response?.data?.message || err.message || 'Failed to load property details';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const formatArea = (area) => {
    if (!area) return 'N/A';
    const units = {
      'sq_feet': 'sq. ft.',
      'sq_meters': 'sq. m.',
      'acres': 'acres',
      'hectares': 'hectares'
    };
    return `${area.value?.toLocaleString() || 0} ${units[area.unit] || area.unit}`;
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  const getPropertyTypeIcon = (type) => {
    switch (type) {
      case 'residential': return HomeIcon;
      case 'commercial': return BriefcaseIcon;
      case 'agricultural': return BuildingLibraryIcon;
      default: return BuildingOfficeIcon;
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      'verified': 'bg-green-500',
      'pending': 'bg-yellow-500',
      'submitted': 'bg-yellow-500',
      'under_verification': 'bg-blue-500',
      'rejected': 'bg-red-500',
      'draft': 'bg-gray-500',
      'dispute': 'bg-orange-500'
    };
    return colors[status] || 'bg-yellow-500';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400 mx-auto"></div>
          <p className="text-slate-300 mt-4">{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 py-12 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-red-900/30 border border-red-500/50 rounded-xl p-6 text-center">
            <p className="text-red-300 mb-4">{error || 'Property not found'}</p>
            <Link
              to="/land/my-properties"
              className="inline-flex items-center text-blue-400 hover:text-blue-300"
            >
              <ArrowLeftIcon className="h-4 w-4 mr-2" />
              {t('land.backToLandRegistry')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const PropertyIcon = getPropertyTypeIcon(property.propertyType);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 py-12 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Link
            to="/land/my-properties"
            className="inline-flex items-center text-blue-400 hover:text-blue-300 mb-6"
          >
            <ArrowLeftIcon className="h-4 w-4 mr-2" />
            Back to My Properties
          </Link>

          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-4">
              <div className="p-3 bg-blue-600/20 rounded-xl">
                <PropertyIcon className="h-8 w-8 text-blue-400" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white mb-2">
                  {property.propertyId}
                </h1>
                <div className="flex items-center space-x-3">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium text-white ${getStatusColor(property.status || 'pending')}`}>
                    {(property.status || 'pending')?.toUpperCase().replace('_', ' ')}
                  </span>
                  <span className="text-slate-400 text-sm capitalize">
                    {property.propertyType || 'Unknown'} Property
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Blockchain Status */}
        {property.blockchain && (
          <div className={`mb-6 p-6 rounded-xl backdrop-blur-sm ${
            property.blockchain.verified
              ? 'bg-green-900/30 border border-green-500/50'
              : 'bg-yellow-900/30 border border-yellow-500/50'
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                {property.blockchain.verified ? (
                  <CheckBadgeIcon className="h-12 w-12 text-green-400" />
                ) : (
                  <ClockIcon className="h-12 w-12 text-yellow-400" />
                )}
                <div className="ml-4">
                  <h3 className="text-xl font-bold text-white">
                    {property.blockchain.verified ? t('land.verifiedOnBlockchain') : t('land.pendingVerification')}
                  </h3>
                  <p className={property.blockchain.verified ? 'text-green-300' : 'text-yellow-300'}>
                    {property.blockchain.verified 
                      ? t('land.propertyRecordSecured')
                      : t('land.propertyNotYetVerified')}
                  </p>
                </div>
              </div>
              <CubeTransparentIcon className={`h-8 w-8 ${property.blockchain.verified ? 'text-green-400' : 'text-yellow-400'}`} />
            </div>
            
            {property.blockchain.txHash && (
              <div className="mt-4 p-3 bg-slate-800/50 rounded-lg">
                <p className="text-sm text-slate-400 mb-1">Transaction Hash</p>
                <p className="font-mono text-sm text-slate-300 break-all">{property.blockchain.txHash}</p>
              </div>
            )}
          </div>
        )}

        {/* Property Details Grid */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Basic Information */}
          <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center">
              <BuildingOfficeIcon className="h-5 w-5 mr-2 text-blue-400" />
              Property Information
            </h2>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-slate-400">Property ID</p>
                <p className="text-white font-medium">{property.propertyId}</p>
              </div>
              <div>
                <p className="text-sm text-slate-400">Survey Number</p>
                <p className="text-white font-medium">{property.surveyNumber || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-slate-400">Property Type</p>
                <p className="text-white font-medium capitalize">{property.propertyType}</p>
              </div>
              <div>
                <p className="text-sm text-slate-400">Land Use</p>
                <p className="text-white font-medium capitalize">{property.landUse || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-slate-400">Area</p>
                <p className="text-white font-medium">{formatArea(property.area)}</p>
              </div>
            </div>
          </div>

          {/* Location Details */}
          <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center">
              <MapPinIcon className="h-5 w-5 mr-2 text-blue-400" />
              Location Details
            </h2>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-slate-400">Address</p>
                <p className="text-white">{property.location?.address || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-slate-400">Village/Locality</p>
                <p className="text-white">{property.location?.village || property.location?.locality || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-slate-400">District</p>
                <p className="text-white">{property.location?.district || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-slate-400">State</p>
                <p className="text-white">{property.location?.state || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-slate-400">Pincode</p>
                <p className="text-white">{property.location?.pincode || 'N/A'}</p>
              </div>
            </div>
          </div>

          {/* Financial Details */}
          {(property.marketValue || property.guidanceValue) && (
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
              <h2 className="text-xl font-bold text-white mb-4 flex items-center">
                <CurrencyRupeeIcon className="h-5 w-5 mr-2 text-blue-400" />
                Financial Details
              </h2>
              <div className="space-y-3">
                {property.marketValue && (
                  <div>
                    <p className="text-sm text-slate-400">Market Value</p>
                    <p className="text-white font-medium text-lg">{formatCurrency(property.marketValue)}</p>
                  </div>
                )}
                {property.guidanceValue && (
                  <div>
                    <p className="text-sm text-slate-400">Guidance Value</p>
                    <p className="text-white font-medium text-lg">{formatCurrency(property.guidanceValue)}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Verification Details */}
          <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center">
              <CalendarIcon className="h-5 w-5 mr-2 text-blue-400" />
              Verification Details
            </h2>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-slate-400">Status</p>
                <p className="text-white font-medium capitalize">{(property.status || 'pending')?.replace('_', ' ')}</p>
              </div>
              {property.verifiedAt && (
                <div>
                  <p className="text-sm text-slate-400">Verified On</p>
                  <p className="text-white">{new Date(property.verifiedAt).toLocaleDateString()}</p>
                </div>
              )}
              {property.createdAt && (
                <div>
                  <p className="text-sm text-slate-400">Registered On</p>
                  <p className="text-white">{new Date(property.createdAt).toLocaleDateString()}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Documents Section */}
        {property.documents && property.documents.length > 0 && (
          <div className="mt-6 bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center">
              <DocumentTextIcon className="h-5 w-5 mr-2 text-blue-400" />
              Documents
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              {property.documents.map((doc, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-slate-700/50 rounded-lg">
                  <div className="flex items-center">
                    <DocumentTextIcon className="h-5 w-5 text-blue-400 mr-3" />
                    <div>
                      <p className="text-white font-medium">{doc.type}</p>
                      <p className="text-xs text-slate-400">{doc.name}</p>
                    </div>
                  </div>
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-400 hover:text-blue-300 text-sm"
                  >
                    View
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Notes */}
        {property.notes && (
          <div className="mt-6 bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
            <h2 className="text-xl font-bold text-white mb-2">Notes</h2>
            <p className="text-slate-300">{property.notes}</p>
          </div>
        )}
      </div>
    </div>
  );
}
