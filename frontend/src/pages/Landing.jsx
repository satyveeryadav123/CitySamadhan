import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FaPhoneAlt, FaSms, FaMobileAlt, FaShieldAlt, FaFileContract, FaChartLine, FaSearch, FaFileAlt, FaMapMarkedAlt } from 'react-icons/fa';
import { useAuthStore } from '../store/authStore';
import LanguageSelector from '../components/LanguageSelector';

const Landing = () => {
  const { isAuthenticated, user } = useAuthStore();
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      {/* Navbar */}
      <nav className="bg-slate-900/80 backdrop-blur-sm border-b border-slate-700 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-white">CitySamadhan <span className="text-blue-400">🏛️</span></h1>
            </div>
            <div className="flex items-center space-x-4">
              <Link to="/track" className="text-slate-300 hover:text-white text-sm font-medium transition-colors">
                🔍 {t('nav.trackComplaint')}
              </Link>
              <Link to="/land" className="text-slate-300 hover:text-white text-sm font-medium transition-colors">
                🏛️ {t('nav.landRegistry')}
              </Link>
              {isAuthenticated ? (
                <>
                  <span className="text-slate-400 text-sm">{t('nav.welcome')}, {user?.name}</span>
                  <Link
                    to="/dashboard"
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                  >
                    {t('nav.dashboard')}
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/login" className="text-slate-300 hover:text-white text-sm font-medium transition-colors">
                    {t('nav.login')}
                  </Link>
                </>
              )}
              {/* Language Selector */}
              <LanguageSelector variant="compact" />
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="relative overflow-hidden">
        {/* Decorative blur blobs */}
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-500/20 rounded-full filter blur-3xl"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-purple-500/20 rounded-full filter blur-3xl"></div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 mb-6 px-4 py-2 bg-blue-600/20 backdrop-blur-sm rounded-full border border-blue-500/30 text-blue-300 text-sm">
              <span>✨</span>
              <span>{t('hero.badge')}</span>
            </div>
            <h1 className="text-5xl md:text-6xl font-extrabold text-white mb-6 leading-tight">
              {t('hero.title')}{' '}
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">{t('hero.titleHighlight')}</span>
            </h1>
            <p className="text-xl text-slate-300 mb-10 max-w-3xl mx-auto leading-relaxed">
              {t('hero.description')}
            </p>
            <div className="flex justify-center gap-4 mb-8 flex-wrap">
              <Link
                to="/complaint"
                className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-xl text-lg font-semibold transition-all shadow-lg shadow-blue-600/30 hover:shadow-blue-600/50"
              >
                <span>🚀</span>
                <span>{t('hero.fileComplaint')}</span>
              </Link>
              <Link
                to="/track"
                className="inline-flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-white px-8 py-4 rounded-xl text-lg font-semibold transition-all border border-slate-600"
              >
                <span>🔍</span>
                <span>{t('hero.trackStatus')}</span>
              </Link>
            </div>
            <div className="flex justify-center gap-4 text-sm flex-wrap">
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-slate-800/50 rounded-full border border-slate-700 text-slate-300">
                <span>✅</span>
                <span>{t('hero.blockchainVerified')}</span>
              </span>
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-slate-800/50 rounded-full border border-slate-700 text-slate-300">
                <span>📱</span>
                <span>{t('hero.smsUpdates')}</span>
              </span>
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-slate-800/50 rounded-full border border-slate-700 text-slate-300">
                <span>🔒</span>
                <span>{t('hero.secure')}</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Features Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <h2 className="text-4xl font-bold text-center text-white mb-4">
          {t('features.title')}
        </h2>
        <p className="text-center text-slate-300 mb-12 max-w-2xl mx-auto">
          {t('features.subtitle')}
        </p>
        <div className="grid md:grid-cols-3 gap-6">
          <FeatureCard
            icon={<FaFileAlt className="text-5xl" />}
            title={t('features.noRegistration')}
            description={t('features.noRegistrationDesc')}
          />
          <FeatureCard
            icon={<FaShieldAlt className="text-5xl float-animate" />}
            title={t('features.blockchainVerified')}
            description={t('features.blockchainVerifiedDesc')}
          />
          <FeatureCard
            icon={<FaSearch className="text-5xl" />}
            title={t('features.publicTracking')}
            description={t('features.publicTrackingDesc')}
          />
          <FeatureCard
            icon={<FaSms className="text-5xl" />}
            title={t('features.smsUpdates')}
            description={t('features.smsUpdatesDesc')}
          />
          <FeatureCard
            icon={<FaMobileAlt className="text-5xl" />}
            title={t('features.multiChannel')}
            description={t('features.multiChannelDesc')}
          />
          <FeatureCard
            icon={<FaChartLine className="text-5xl" />}
            title={t('features.realTimeStatus')}
            description={t('features.realTimeStatusDesc')}
          />
        </div>
      </div>

      {/* How It Works */}
      <div className="bg-slate-800/50 backdrop-blur-sm py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-bold text-center text-white mb-4">
            {t('howItWorks.title')}
          </h2>
          <p className="text-center text-slate-300 mb-12 max-w-2xl mx-auto">
            {t('howItWorks.subtitle')}
          </p>
          <div className="grid md:grid-cols-4 gap-8">
            <Step number="1" title={t('howItWorks.step1')} description={t('howItWorks.step1Desc')} />
            <Step number="2" title={t('howItWorks.step2')} description={t('howItWorks.step2Desc')} />
            <Step number="3" title={t('howItWorks.step3')} description={t('howItWorks.step3Desc')} />
            <Step number="4" title={t('howItWorks.step4')} description={t('howItWorks.step4Desc')} />
          </div>
        </div>
      </div>

      {/* Blockchain Info Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="relative rounded-3xl overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600"></div>
          
          <div className="relative p-12 text-white text-center">
            <div className="inline-block text-6xl mb-4">🔗</div>
            <h2 className="text-4xl font-bold mb-4">{t('blockchain.title')}</h2>
            <p className="text-xl mb-10 opacity-95 max-w-3xl mx-auto leading-relaxed">
              {t('blockchain.description')}
            </p>
            <div className="grid md:grid-cols-3 gap-6 mt-8">
              <div className="bg-white/10 rounded-2xl p-8 backdrop-blur border border-white/20 hover:-translate-y-2 transition-transform duration-300">
                <div className="text-5xl mb-3">🔒</div>
                <h3 className="font-bold text-lg mb-2">{t('blockchain.immutable')}</h3>
                <p className="text-sm opacity-90">{t('blockchain.immutableDesc')}</p>
              </div>
              <div className="bg-white/10 rounded-2xl p-8 backdrop-blur border border-white/20 hover:-translate-y-2 transition-transform duration-300">
                <div className="text-5xl mb-3">✅</div>
                <h3 className="font-bold text-lg mb-2">{t('blockchain.verifiable')}</h3>
                <p className="text-sm opacity-90">{t('blockchain.verifiableDesc')}</p>
              </div>
              <div className="bg-white/10 rounded-2xl p-8 backdrop-blur border border-white/20 hover:-translate-y-2 transition-transform duration-300">
                <div className="text-5xl mb-3">⏱️</div>
                <h3 className="font-bold text-lg mb-2">{t('blockchain.timestamped')}</h3>
                <p className="text-sm opacity-90">{t('blockchain.timestampedDesc')}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="relative bg-gradient-to-r from-blue-700 to-purple-700 overflow-hidden">
        <div className="absolute top-10 left-10 w-80 h-80 bg-blue-500/30 rounded-full filter blur-3xl"></div>
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-purple-500/30 rounded-full filter blur-3xl"></div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
          <h2 className="text-4xl font-bold text-white mb-4">
            {t('cta.title')}
          </h2>
          <p className="text-xl text-indigo-100 mb-10 max-w-2xl mx-auto">
            {t('cta.subtitle')}
          </p>
          <div className="flex justify-center gap-4 flex-wrap">
            <Link
              to="/complaint"
              className="inline-flex items-center gap-2 bg-white text-primary-600 px-8 py-4 rounded-full text-lg font-bold hover:scale-105 hover:shadow-2xl transition-all shadow-xl"
            >
              <span>🚀</span>
              <span>{t('cta.fileComplaint')}</span>
            </Link>
            <Link
              to="/track"
              className="inline-flex items-center gap-2 bg-white/10 backdrop-blur text-white px-8 py-4 rounded-full text-lg font-semibold border-2 border-white/30 hover:bg-white/20 hover:scale-105 transition-all shadow-xl"
            >
              <span>🔍</span>
              <span>{t('cta.trackComplaint')}</span>
            </Link>
            <Link
              to="/land"
              className="inline-flex items-center gap-2 bg-success text-white px-8 py-4 rounded-full text-lg font-semibold hover:scale-105 transition-all shadow-xl"
            >
              <span>🏛️</span>
              <span>{t('cta.landRegistry')}</span>
            </Link>
          </div>
          <p className="text-indigo-100 mt-8 text-sm">
            {t('cta.staffLogin')}
          </p>
        </div>
      </div>

      {/* Footer */}
      <footer className="relative bg-slate-900 text-white py-12 overflow-hidden border-t border-slate-700">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600/10 to-purple-600/10"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8 mb-8">
            <div>
              <h3 className="text-2xl font-bold mb-4 text-white">CitySamadhan <span className="text-blue-400">🏛️</span></h3>
              <p className="text-slate-300 leading-relaxed">
                {t('footer.description')}
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4 text-blue-400">{t('footer.quickLinks')}</h3>
              <ul className="space-y-3">
                <li><Link to="/complaint" className="text-slate-300 hover:text-blue-400 transition-colors">{t('footer.fileComplaint')}</Link></li>
                <li><Link to="/track" className="text-slate-300 hover:text-blue-400 transition-colors">{t('footer.trackStatus')}</Link></li>
                <li><Link to="/land" className="text-slate-300 hover:text-blue-400 transition-colors">{t('footer.landRegistry')}</Link></li>
                <li><Link to="/land/verify" className="text-slate-300 hover:text-blue-400 transition-colors">{t('footer.verifyProperty')}</Link></li>
                <li><Link to="/login" className="text-slate-300 hover:text-blue-400 transition-colors">{t('footer.staffLogin')}</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4 text-purple-400">{t('footer.contact')}</h3>
              <ul className="space-y-3 text-slate-300">
                <li className="flex items-center gap-2 hover:text-blue-400 transition-colors">
                  <span>📧</span>
                  <span>support@citysamadhan.in</span>
                </li>
                <li className="flex items-center gap-2 hover:text-blue-400 transition-colors">
                  <span>📞</span>
                  <span>9876543210</span>
                </li>
                <li className="flex items-center gap-2 hover:text-purple-400 transition-colors">
                  <span>🔗</span>
                  <span>Sepolia Testnet</span>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-700 pt-8 text-center">
            <p className="text-slate-300 font-medium">{t('footer.copyright')}</p>
            <p className="text-slate-400 mt-3 text-sm flex items-center justify-center gap-4">
              <span className="inline-flex items-center gap-2">
                ⛓️ {t('footer.poweredBy')}
              </span>
              <span className="text-slate-600">|</span>
              <span className="inline-flex items-center gap-2">
                🇮🇳 {t('footer.builtFor')}
              </span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

const FeatureCard = ({ icon, title, description }) => (
  <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-2xl p-8 hover:border-blue-500/50 hover:-translate-y-1 transition-all duration-300 group">
    <div className="mb-4 text-blue-400 group-hover:text-purple-400 transition-colors duration-300">
      {icon}
    </div>
    <h3 className="text-xl font-semibold text-white mb-3">{title}</h3>
    <p className="text-slate-300 leading-relaxed">{description}</p>
  </div>
);

const Step = ({ number, title, description }) => (
  <div className="text-center group">
    <div className="w-20 h-20 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-full flex items-center justify-center text-3xl font-bold mx-auto mb-4 shadow-lg shadow-blue-600/30 group-hover:scale-110 transition-transform duration-300">
      {number}
    </div>
    <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
    <p className="text-slate-300">{description}</p>
  </div>
);

export default Landing;
