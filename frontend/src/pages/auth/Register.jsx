import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../store/authStore';
import LanguageSelector from '../../components/LanguageSelector';
import toast from 'react-hot-toast';

const ROLES = [
  { value: 'citizen', label: 'Citizen / नागरिक' },
  { value: 'field_worker', label: 'Field Worker / फील्ड वर्कर' },
  { value: 'department_officer', label: 'Department Officer / विभाग अधिकारी' },
  { value: 'department_head', label: 'Department Head / विभाग प्रमुख' },
  { value: 'call_center_agent', label: 'Call Center Agent / कॉल सेंटर एजेंट' },
  { value: 'ward_admin', label: 'Ward Admin / वार्ड एडमिन' },
  { value: 'city_admin', label: 'City Admin / सिटी एडमिन' }
  // Note: System Admin & Super Admin cannot self-register - use pre-set credentials
];

const DEPARTMENTS = [
  { value: '', label: 'Select Department / विभाग चुनें' },
  { value: 'water', label: 'Water Supply / जल आपूर्ति' },
  { value: 'electricity', label: 'Electricity / बिजली' },
  { value: 'roads', label: 'Roads & Transport / सड़क एवं परिवहन' },
  { value: 'sanitation', label: 'Sanitation / स्वच्छता' },
  { value: 'health', label: 'Health / स्वास्थ्य' },
  { value: 'education', label: 'Education / शिक्षा' }
];

const Register = () => {
  const navigate = useNavigate();
  const { register, loading } = useAuthStore();
  const { t } = useTranslation();
  
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'citizen',
    department: '',
    language: 'en'
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const needsDepartment = ['field_worker', 'department_officer', 'department_head'].includes(formData.role);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validations
    if (!formData.name || !formData.phone || !formData.password) {
      toast.error('Please fill all required fields');
      return;
    }

    if (needsDepartment && !formData.department) {
      toast.error('Please select a department');
      return;
    }

    if (formData.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    try {
      const userData = {
        name: formData.name,
        phone: formData.phone,
        email: formData.email || undefined,
        password: formData.password,
        authMethod: 'password',
        role: formData.role,
        department: needsDepartment ? formData.department : undefined,
        language: formData.language
      };

      await register(userData);
      toast.success('Registration successful! Please login.');
      navigate('/login');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      {/* Language Selector - Top Right */}
      <div className="absolute top-4 right-4">
        <LanguageSelector variant="compact" />
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <Link to="/" className="flex justify-center">
          <h1 className="text-3xl font-bold text-white">CitySamadhan <span className="text-blue-400">🏛️</span></h1>
        </Link>
        <h2 className="mt-6 text-center text-3xl font-bold text-white">
          {t('auth.registerTitle')}
        </h2>
        <p className="mt-2 text-center text-sm text-slate-400">
          {t('auth.registerSubtitle')}
        </p>
        <p className="mt-1 text-center text-sm text-slate-400">
          {t('auth.haveAccount')}{' '}
          <Link to="/login" className="font-medium text-blue-400 hover:text-blue-300">
            {t('auth.signIn')}
          </Link>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 py-8 px-4 shadow-lg sm:rounded-lg sm:px-10">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Role Selection */}
            <div>
              <label className="block text-sm font-medium text-slate-300">
                Role / भूमिका *
              </label>
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="mt-1 block w-full px-3 py-2 bg-slate-700 border border-slate-600 text-white rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              >
                {ROLES.map(role => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Department Selection (for non-citizen roles) */}
            {needsDepartment && (
              <div>
                <label className="block text-sm font-medium text-slate-300">
                  Department / विभाग *
                </label>
                <select
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  required
                  className="mt-1 block w-full px-3 py-2 bg-slate-700 border border-slate-600 text-white rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                >
                  {DEPARTMENTS.map(dept => (
                    <option key={dept.value} value={dept.value}>
                      {dept.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Name */}
            <div>
              <label className="block text-sm font-medium text-slate-300">
                {t('auth.name')} *
              </label>
              <input
                type="text"
                name="name"
                required
                value={formData.name}
                onChange={handleChange}
                className="mt-1 block w-full px-3 py-2 bg-slate-700 border border-slate-600 text-white placeholder-slate-400 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {/* Phone */}
            <div>
              <label className="block text-sm font-medium text-slate-300">
                {t('auth.phone')} *
              </label>
              <input
                type="tel"
                name="phone"
                required
                pattern="[6-9][0-9]{9}"
                placeholder="9876543210"
                value={formData.phone}
                onChange={handleChange}
                className="mt-1 block w-full px-3 py-2 bg-slate-700 border border-slate-600 text-white placeholder-slate-400 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {/* Email (Optional) */}
            <div>
              <label className="block text-sm font-medium text-slate-300">
                {t('auth.email')} ({t('common.optional')})
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="mt-1 block w-full px-3 py-2 bg-slate-700 border border-slate-600 text-white placeholder-slate-400 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-slate-300">
                {t('auth.password')} *
              </label>
              <input
                type="password"
                name="password"
                required
                minLength="6"
                placeholder="Min 6 characters"
                value={formData.password}
                onChange={handleChange}
                className="mt-1 block w-full px-3 py-2 bg-slate-700 border border-slate-600 text-white placeholder-slate-400 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300">
                {t('auth.confirmPassword')} *
              </label>
              <input
                type="password"
                name="confirmPassword"
                required
                placeholder="Confirm password"
                value={formData.confirmPassword}
                onChange={handleChange}
                className="mt-1 block w-full px-3 py-2 bg-slate-700 border border-slate-600 text-white placeholder-slate-400 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {/* Language */}
            <div>
              <label className="block text-sm font-medium text-slate-300">
                {t('common.selectLanguage')}
              </label>
              <select
                name="language"
                value={formData.language}
                onChange={handleChange}
                className="mt-1 block w-full px-3 py-2 bg-slate-700 border border-slate-600 text-white rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="en">{t('languages.en')}</option>
                <option value="hi">{t('languages.hi')}</option>
                <option value="mr">{t('languages.mr')}</option>
                <option value="ta">{t('languages.ta')}</option>
                <option value="te">{t('languages.te')}</option>
                <option value="bn">{t('languages.bn')}</option>
                <option value="gu">{t('languages.gu')}</option>
              </select>
            </div>

            {/* Submit Button */}
            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
              >
                {loading ? t('common.submitting') : t('auth.signUp')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Register;
