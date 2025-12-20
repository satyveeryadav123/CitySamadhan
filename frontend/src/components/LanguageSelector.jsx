import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { FaGlobe, FaChevronDown } from 'react-icons/fa';
import { languages } from '../i18n';

const LanguageSelector = ({ variant = 'default' }) => {
  const { i18n, t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Get short language code (e.g., 'en' from 'en-US')
  const getShortLangCode = (lang) => {
    if (!lang) return 'en';
    return lang.split('-')[0].split('_')[0];
  };

  const currentLangCode = getShortLangCode(i18n.language);
  const currentLanguage = languages.find(lang => lang.code === currentLangCode) || languages[0];

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const changeLanguage = async (langCode) => {
    try {
      await i18n.changeLanguage(langCode);
      // Force localStorage update
      localStorage.setItem('i18nextLng', langCode);
      setIsOpen(false);
      // Trigger a re-render by updating document language
      document.documentElement.lang = langCode;
    } catch (error) {
      console.error('Error changing language:', error);
    }
  };

  // Compact variant for navbar
  if (variant === 'compact') {
    return (
      <div className="relative" ref={dropdownRef}>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 px-3 py-2 text-slate-300 hover:text-white transition-colors rounded-lg hover:bg-slate-800/50"
        >
          <FaGlobe className="text-blue-400" />
          <span className="text-sm font-medium">{currentLanguage.nativeName}</span>
          <FaChevronDown className={`text-xs transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        {isOpen && (
          <div className="absolute right-0 mt-2 w-48 bg-slate-800 border border-slate-700 rounded-xl shadow-xl overflow-hidden z-50">
            <div className="py-2">
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => changeLanguage(lang.code)}
                  className={`w-full px-4 py-3 text-left flex items-center gap-3 hover:bg-slate-700/50 transition-colors ${
                    currentLangCode === lang.code ? 'bg-blue-600/20 text-blue-400' : 'text-slate-300'
                  }`}
                >
                  <span className="text-lg">{lang.flag}</span>
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">{lang.nativeName}</span>
                    <span className="text-xs text-slate-500">{lang.name}</span>
                  </div>
                  {currentLangCode === lang.code && (
                    <span className="ml-auto text-blue-400">✓</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Default variant with full dropdown
  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2.5 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-300 hover:text-white hover:border-blue-500/50 transition-all"
      >
        <FaGlobe className="text-blue-400" />
        <span className="text-sm font-medium">{currentLanguage.flag} {currentLanguage.nativeName}</span>
        <FaChevronDown className={`text-xs transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 bg-slate-800 border border-slate-700 rounded-xl shadow-xl overflow-hidden z-50">
          <div className="px-4 py-3 border-b border-slate-700">
            <p className="text-xs text-slate-400 uppercase tracking-wide">{t('common.selectLanguage')}</p>
          </div>
          <div className="py-2 max-h-80 overflow-y-auto">
            {languages.map((lang) => (
              <button
                key={lang.code}
                onClick={() => changeLanguage(lang.code)}
                className={`w-full px-4 py-3 text-left flex items-center gap-3 hover:bg-slate-700/50 transition-colors ${
                  currentLangCode === lang.code ? 'bg-blue-600/20' : ''
                }`}
              >
                <span className="text-xl">{lang.flag}</span>
                <div className="flex flex-col flex-1">
                  <span className={`text-sm font-medium ${currentLangCode === lang.code ? 'text-blue-400' : 'text-white'}`}>
                    {lang.nativeName}
                  </span>
                  <span className="text-xs text-slate-500">{lang.name}</span>
                </div>
                {currentLangCode === lang.code && (
                  <span className="text-blue-400 text-lg">✓</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default LanguageSelector;
