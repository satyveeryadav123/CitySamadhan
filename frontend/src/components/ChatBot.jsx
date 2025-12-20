import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ChatBubbleLeftRightIcon,
  XMarkIcon,
  PaperAirplaneIcon,
  SparklesIcon,
  MicrophoneIcon,
  StopIcon
} from '@heroicons/react/24/outline';
import axios from 'axios';

const API_BASE_URL = 'https://web-production-e9799.up.railway.app/api/v1';

export default function ChatBot() {
  const { t, i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (isOpen && !sessionId) {
      startSession();
    }
  }, [isOpen]);

  const startSession = async () => {
    try {
      const response = await axios.post(`${API_BASE_URL}/session/start`, {
        user_profile: {
          preferred_language: i18n.language === 'hi' ? 'hindi' : 'english'
        }
      });
      
      if (response.data.session_id) {
        setSessionId(response.data.session_id);
        setMessages([{
          role: 'assistant',
          content: response.data.welcome_message || getWelcomeMessage(),
          timestamp: new Date()
        }]);
      }
    } catch (error) {
      console.error('Error starting session:', error);
      setSessionId(`local-${Date.now()}`);
      setMessages([{
        role: 'assistant',
        content: getWelcomeMessage(),
        timestamp: new Date()
      }]);
    }
  };

  const getWelcomeMessage = () => {
    if (i18n.language === 'hi') {
      return `नमस्ते! 🙏 मैं सरकारी योजना सहायक हूं।

मैं आपको बता सकता हूं:
🌾 PM-KISAN, किसान योजनाएं
👩 महिला कल्याण योजनाएं
📚 छात्रवृत्ति योजनाएं
🏠 आवास योजनाएं
🏥 स्वास्थ्य योजनाएं

कैसे मदद करूं?`;
    }
    
    return `Hello! 👋 I'm your Government Schemes Assistant.

I can help you with:
🌾 PM-KISAN, Farmer schemes
👩 Women welfare schemes
📚 Education scholarships
🏠 Housing schemes
🏥 Health schemes

How can I help you?`;
  };

  const sendMessage = async (messageText) => {
    const userMessage = messageText || inputMessage.trim();
    if (!userMessage) return;

    const userMsg = {
      role: 'user',
      content: userMessage,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInputMessage('');
    setIsLoading(true);

    try {
      const response = await axios.post(`${API_BASE_URL}/chat/query`, {
        session_id: sessionId,
        query: userMessage,
        language: i18n.language === 'hi' ? 'hindi' : 'english'
      }, {
        timeout: 10000
      });

      const assistantMsg = {
        role: 'assistant',
        content: response.data.response || response.data.answer || 'No response',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, assistantMsg]);
    } catch (error) {
      console.error('Error sending message:', error);
      const fallbackResponse = getFallbackResponse(userMessage);
      const assistantMsg = {
        role: 'assistant',
        content: fallbackResponse,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, assistantMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const getFallbackResponse = (query) => {
    // Normalize the query - keep original for matching but also create normalized version
    const q = query.toLowerCase().trim();
    
    // Remove common Hindi/English variations and normalize
    const normalized = q
      .replace(/kaise|kese|कैसे/gi, 'how')
      .replace(/banaye|bnwaye|banwaye|banaen|बनाये|बनवाये/gi, 'make')
      .replace(/milega|milta|मिलेगा/gi, 'get')
      .replace(/chahiye|chaiye|चाहिए/gi, 'want')
      .replace(/batao|bataye|बताओ/gi, 'tell');
    
    // Ayushman Bharat / Health Card (check FIRST - most common query)
    if (q.includes('ayushman') || q.includes('aayushman') || q.includes('ayusman') || 
        q.includes('aayusman') || q.includes('ayushmaan') || q.includes('aayushmaan') ||
        q.includes('आयुष्मान') || q.includes('pmjay') || q.includes('pm-jay') ||
        q.includes('pm jay') || q.includes('golden card') || q.includes('health card') ||
        q.includes('healthcard') || q.includes('swasthya card') || q.includes('स्वास्थ्य कार्ड') ||
        (q.includes('health') && q.includes('card')) ||
        (q.includes('5 lakh') || q.includes('5lakh') || q.includes('पांच लाख'))) {
      return `**Ayushman Bharat Card (PM-JAY):**

🏥 **Coverage:** ₹5 lakh/family/year (FREE!)

✅ **Card kaise banaye:**
1. Nearest CSC/Jan Seva Kendra jaaye
2. Ration card + Aadhaar le jaaye
3. Eligibility check hogi
4. Golden Card turant milega!

📱 **Check eligibility:** mera.pmjay.gov.in
📞 **Helpline:** 14555

**Benefits:** 
- Cashless treatment
- 1,400+ procedures covered
- All govt & empanelled hospitals

**Documents:** Aadhaar, Ration Card, Photo`;
    }
    
    // Health Schemes (general)
    if (q.includes('health') || q.includes('स्वास्थ्य') || q.includes('swasthya') || 
        q.includes('medical') || q.includes('hospital') || q.includes('ilaj') ||
        q.includes('ilaaj') || q.includes('dawai') || q.includes('dawa') ||
        q.includes('दवाई') || q.includes('treatment') || q.includes('bimari') ||
        q.includes('बीमारी') || q.includes('doctor')) {
      return `**Health Schemes:**

🏥 **Ayushman Bharat (PM-JAY):**
- ₹5 lakh coverage/family
- Free treatment in govt/empanelled hospitals
- Card: mera.pmjay.gov.in

💊 **Jan Aushadhi Kendras:**
- Medicines 50-90% cheaper
- Same quality, low price
- Find: janaushadhi.gov.in

👶 **Janani Suraksha Yojana:**
- Cash for hospital delivery
- ₹1,400 (rural), ₹1,000 (urban)

🩺 **Free Health Checkups:**
- Govt hospitals me free
- ASHA workers se contact kare

Kaunsi scheme chahiye? "Ayushman card" ya "Jan Aushadhi"?`;
    }

    // PM-KISAN (specific)
    if (q.includes('pm kisan') || q.includes('pm-kisan') || q.includes('pmkisan') ||
        q.includes('kisan samman') || q.includes('किसान') || q.includes('kisan') ||
        q.includes('farmer') || q.includes('kheti') || q.includes('खेती') ||
        ((q.includes('pm') || q.includes('pradhan')) && (q.includes('kisan') || q.includes('farmer')))) {
      return `**PM-KISAN:**

💰 **Paisa:** ₹6,000/year (₹2,000 har 4 mahine)

**Apply kaise kare:**
1. pmkisan.gov.in
2. Farmers Corner → New Registration
3. Aadhaar + OTP verify
4. Bank + land details bhare

📋 **Documents:** Aadhaar, bank passbook, land papers
📱 **Status:** pmkisan.gov.in/BeneficiaryStatus
📞 **Helpline:** 155261`;
    }

    // Sukanya (specific)
    if (q.includes('sukanya') || q.includes('सुकन्या') || q.includes('suknya') ||
        (q.includes('beti') && (q.includes('scheme') || q.includes('yojana') || q.includes('योजना'))) ||
        (q.includes('ladki') && q.includes('yojana')) || q.includes('girl scheme')) {
      return `**Sukanya Samriddhi Yojana:**

💰 **Interest:** 8.2% (tax-free!)
👧 **Age:** 10 sal tak ki beti
💵 **Invest:** ₹250 to ₹1.5L/year
📅 **Maturity:** 21 years

**Account:** Post Office ya bank me
**Document:** Birth certificate

Tax saving + High returns!`;
    }

    // Ration Card (specific)
    if (q.includes('ration') || q.includes('राशन') || q.includes('rashan') ||
        q.includes('bpl') || q.includes('apl') || q.includes('antyodaya') ||
        (q.includes('card') && (q.includes('food') || q.includes('khana')))) {
      return `**Ration Card:**

📋 **Types:** APL, BPL, Antyodaya

**Apply:**
State food portal par online
Ya CSC se

**Documents:** Aadhaar, address proof, income, photo

**Check:** State food dept website`;
    }

    // MUDRA Loan (specific)
    if (q.includes('mudra') || q.includes('मुद्रा') || 
        (q.includes('loan') && (q.includes('business') || q.includes('vyapar') || q.includes('dukan'))) ||
        q.includes('business loan') || q.includes('vyapar loan') ||
        q.includes('rozgar') || q.includes('रोज़गार')) {
      return `**MUDRA Loan:**

💰 **Amount:** ₹10 lakh tak

**Categories:**
- Shishu: ₹50K
- Kishore: ₹5L  
- Tarun: ₹10L

**Apply:** Bank me jaake
No collateral!

**Website:** udyamimitra.in`;
    }

    // PM Awas (specific)
    if (q.includes('awas') || q.includes('आवास') || q.includes('aawas') ||
        q.includes('housing') || q.includes('ghar') || q.includes('घर') ||
        q.includes('makaan') || q.includes('मकान') || q.includes('home loan') ||
        (q.includes('pm') && (q.includes('house') || q.includes('home')))) {
      return `**PM Awas Yojana:**

🏠 **Subsidy:** ₹2.67 lakh

**Types:**
- Urban: pmaymis.gov.in
- Gramin: pmayg.nic.in

**Eligibility:** Pehli baar ghar lene wale
**Documents:** Aadhaar, income, property docs
📞 **Helpline:** 1800-11-6163`;
    }

    // Scholarships (specific)
    if (q.includes('scholarship') || q.includes('छात्रवृत्ति') || q.includes('chatravriti') ||
        (q.includes('student') && q.includes('scheme')) ||
        q.includes('padhai') || q.includes('पढ़ाई') || q.includes('education') ||
        q.includes('fee') || q.includes('school') || q.includes('college')) {
      return `**Scholarships:**

📚 **National Scholarship Portal:**
scholarships.gov.in

**Types:**
- Pre-Matric (Class 9-10)
- Post-Matric (11+)
- PM Scholarship (₹2,500-3,000)

**Documents:** Marksheet, Aadhaar, bank, income proof

Last date: Sept-Oct usually`;
    }

    // Pension (specific)
    if (q.includes('pension') || q.includes('पेंशन') || q.includes('old age') ||
        q.includes('budhapa') || q.includes('बुढ़ापा') || q.includes('vridha') ||
        q.includes('वृद्धा') || q.includes('senior citizen') || q.includes('retirement')) {
      return `**Pension Schemes:**

👴 **PM Kisan Maan Dhan:**
₹3,000/month after 60
Farmers ke liye

👵 **Atal Pension:**
₹1,000-5,000/month

**National Pension (NPS):**
Tax benefits, market returns

Apply: Bank ya CSC`;
    }

    // Women welfare schemes (specific)
    if (q.includes('women') || q.includes('mahila') || q.includes('महिला') ||
        q.includes('lady') || q.includes('aurat') || q.includes('औरत') ||
        q.includes('wife') || q.includes('patni') || q.includes('stree')) {
      return `**Mahila (Women) Schemes:**

👩 **Ujjwala Yojana:**
- Free LPG connection
- ₹1,600 subsidy
- BPL families

💰 **Mahila Samman Bachat Patra:**
- ₹2 lakh invest kar sakte ho
- 7.5% interest rate
- 2 years maturity

👩‍🎓 **Women Scholarships:**
- Higher education ke liye
- CBSE Udaan scheme

🏦 **Mudra for Women:**
- Business loan ₹10 lakh tak
- No collateral needed

📱 **Apply:** Nearest bank/CSC
📞 **Helpline:** 181 (Women helpline)

Kaunsi scheme chahiye?`;
    }

    // Beti schemes (specific)
    if (q.includes('beti') || q.includes('बेटी') || q.includes('girl child') ||
        q.includes('ladki') || q.includes('लड़की') || q.includes('daughter')) {
      return `**Beti Schemes:**

👧 **Sukanya Samriddhi:** 8.2% return
👧 **Beti Bachao Beti Padhao:** Education focus
📚 **Girl child scholarships:** Priority

**Benefits:**
- Free education
- Higher education schemes
- Safety programs

District Women office se contact kare`;
    }

    // Ujjwala Yojana (specific)
    if (q.includes('ujjwala') || q.includes('उज्ज्वला') || q.includes('lpg') ||
        q.includes('gas') || q.includes('cylinder') || q.includes('silinder') ||
        q.includes('rasoi') || q.includes('रसोई')) {
      return `**Ujjwala Yojana:**

🔥 **FREE LPG Connection!**

✅ **Benefits:**
- Free gas connection
- First cylinder free
- ₹1,600 subsidy

📋 **Eligibility:**
- BPL family
- No existing LPG connection
- Adult woman of household

📱 **Apply:** 
- Gas agency jaaye
- Online: pmuy.gov.in

**Documents:** Aadhaar, BPL card, bank passbook

📞 **Helpline:** 1800-266-6696`;
    }

    // Jan Aushadhi (specific)
    if (q.includes('aushadhi') || q.includes('औषधि') || q.includes('medicine') || 
        q.includes('pharmacy') || q.includes('dawai') || q.includes('दवाई') ||
        q.includes('sasti dawa') || q.includes('cheap medicine') || q.includes('generic')) {
      return `**Jan Aushadhi Kendra:**

💊 **Discount:** 50-90% on medicines!
🏪 **Stores:** 9,000+ all India

**Find nearest:**
janaushadhi.gov.in/locatecentre

Same quality, kam price!`;
    }

    // General/Welcome (only if truly general)
    if (q.includes('help') || q.includes('madad') || q.includes('मदद') ||
        q.includes('scheme') || q.includes('yojana') || q.includes('योजना') ||
        q.includes('sarkari') || q.includes('सरकारी') || q.includes('government') ||
        q.length < 10) {
      return `Kisi bhi scheme ke baare me seedha pucho:

🌾 "PM KISAN apply kaise kare"
🏥 "Ayushman card kaise banaye"
👧 "beti ke liye scheme"
🏠 "ghar ke liye yojana"
📚 "scholarship chahiye"
💼 "business loan"
📋 "ration card banwana hai"
👵 "pension scheme"
👩 "mahila yojana"

Direct question pucho!`;
    }

    // If no match, provide helpful default with common options
    if (i18n.language === 'hi') {
      return `मुझे समझ नहीं आया। कृपया इनमें से कोई पूछें:

🏥 "Ayushman card kaise banaye"
🌾 "PM KISAN ke liye apply"  
👩 "Mahila yojana batao"
🏠 "PM Awas yojana"
📚 "Scholarship scheme"
💼 "Business ke liye loan"
🔥 "Ujjwala gas yojana"

Kya jaanna chahte ho?`;
    }

    return `I couldn't understand that. Please try asking about:

🏥 "Ayushman card" - Health coverage
🌾 "PM KISAN" - Farmer benefits  
👩 "Women schemes" - Mahila yojana
🏠 "PM Awas" - Housing scheme
📚 "Scholarship" - Education
💼 "MUDRA loan" - Business loan
🔥 "Ujjwala" - Free LPG

What would you like to know?`;
  };

  const startRecording = () => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      
      recognition.lang = i18n.language === 'hi' ? 'hi-IN' : 'en-US';
      recognition.continuous = false;
      recognition.interimResults = false;

      setIsRecording(true);

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInputMessage(transcript);
        setIsRecording(false);
        setTimeout(() => sendMessage(transcript), 100);
      };

      recognition.onerror = () => {
        setIsRecording(false);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognition.start();
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const toggleChat = () => {
    setIsOpen(!isOpen);
  };

  return (
    <>
      {/* Chat Icon Button */}
      <button
        onClick={toggleChat}
        className="fixed bottom-6 right-6 z-50 bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4 rounded-full shadow-2xl hover:shadow-blue-500/50 transition-all duration-300 hover:scale-110 group"
        aria-label="Open Chat"
      >
        {isOpen ? (
          <XMarkIcon className="h-7 w-7" />
        ) : (
          <div className="relative">
            <ChatBubbleLeftRightIcon className="h-7 w-7" />
            <span className="absolute -top-1 -right-1 h-3 w-3 bg-green-400 rounded-full animate-pulse"></span>
          </div>
        )}
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 z-50 w-96 h-[600px] bg-white dark:bg-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-200 dark:border-slate-700">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                <SparklesIcon className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-bold text-lg">Government Schemes</h3>
                <p className="text-xs text-blue-100">सरकारी योजना सहायक</p>
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 dark:bg-slate-900">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-white border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white dark:bg-slate-800 rounded-2xl px-4 py-3 border border-slate-200 dark:border-slate-700">
                  <div className="flex space-x-2">
                    <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700">
            <div className="flex items-center space-x-2">
              <button
                onClick={startRecording}
                disabled={isRecording}
                className={`p-2 rounded-lg transition-colors ${
                  isRecording
                    ? 'bg-red-500 text-white'
                    : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
                }`}
              >
                {isRecording ? <StopIcon className="h-5 w-5" /> : <MicrophoneIcon className="h-5 w-5" />}
              </button>
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask about government schemes..."
                className="flex-1 px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={() => sendMessage()}
                disabled={!inputMessage.trim() || isLoading}
                className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <PaperAirplaneIcon className="h-5 w-5" />
              </button>
            </div>
            
            {/* Quick Actions */}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={() => sendMessage('PM-KISAN scheme')}
                className="text-xs bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 px-3 py-1.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
              >
                PM-KISAN
              </button>
              <button
                onClick={() => sendMessage('Ayushman Bharat card kaise banaye')}
                className="text-xs bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 px-3 py-1.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
              >
                Ayushman
              </button>
              <button
                onClick={() => sendMessage('Women welfare schemes batao')}
                className="text-xs bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 px-3 py-1.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
              >
                Women welfare
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
