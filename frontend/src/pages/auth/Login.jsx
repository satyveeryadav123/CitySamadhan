import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../store/authStore';
import LanguageSelector from '../../components/LanguageSelector';
import toast from 'react-hot-toast';

const Login = () => {
  const navigate = useNavigate();
  const { login, loading } = useAuthStore();
  const { t } = useTranslation();
  
  const [formData, setFormData] = useState({
    phone: '',
    password: ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.phone || !formData.password) {
      toast.error('Please enter phone and password');
      return;
    }

    try {
      const credentials = {
        phone: formData.phone,
        password: formData.password,
        authMethod: 'password'
      };

      await login(credentials);
      toast.success('Login successful!');
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Login failed');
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
          <div className="text-center">
            <h1 className="text-4xl font-bold text-white">CitySamadhan <span className="text-blue-400">🏛️</span></h1>
            <p className="text-sm text-slate-400">Digital Governance Platform</p>
          </div>
        </Link>
        <h2 className="mt-6 text-center text-3xl font-bold text-white">
          {t('auth.loginTitle')}
        </h2>
        <p className="mt-2 text-center text-sm text-slate-400">
          {t('auth.noAccount')}{' '}
          <Link to="/register" className="font-medium text-blue-400 hover:text-blue-300">
            {t('auth.signUp')}
          </Link>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 py-8 px-4 shadow-lg sm:rounded-lg sm:px-10">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Phone Number */}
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
                placeholder="Enter password"
                value={formData.password}
                onChange={handleChange}
                className="mt-1 block w-full px-3 py-2 bg-slate-700 border border-slate-600 text-white placeholder-slate-400 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {/* Submit Button */}
            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? (
                  <span className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Logging in...
                  </span>
                ) : (
                  t('auth.signIn')
                )}
              </button>
            </div>
          </form>

          {/* Demo Credentials */}
          <div className="mt-6 p-4 bg-slate-700/50 rounded-lg">
            <h3 className="text-sm font-medium text-slate-300 mb-2">Demo Credentials:</h3>
            <div className="text-xs text-slate-400 space-y-1">
              <p><span className="text-blue-400">Super Admin:</span> 9999999999 / Super@123</p>
              <p><span className="text-green-400">Dept Head:</span> 9888888881 / DeptHead@123</p>
              <p><span className="text-yellow-400">Officer:</span> 9777777771 / Officer@123</p>
              <p><span className="text-orange-400">Field Worker:</span> 9666666661 / Worker@123</p>
              <p><span className="text-purple-400">Citizen:</span> 9111111111 / Citizen@123</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
