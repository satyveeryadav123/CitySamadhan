import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Exotel Service - Complete SMS + Voice IVR Solution
 * 
 * Exotel is India's #1 cloud telephony provider
 * Features:
 * - SMS sending (Transactional + Promotional)
 * - Toll-free numbers
 * - IVR (Interactive Voice Response)
 * - Voice recording + Transcription
 * - Call tracking
 * 
 * Pricing:
 * - SMS: ₹0.12-0.18 per SMS
 * - Calls: ₹0.50-1.00 per minute
 * - Toll-free: ₹500-1000/month
 * 
 * Signup: https://exotel.com/
 * Free Trial: ₹500 credits
 */

// ═══════════════════════════════════════════════════════════════
// CONFIGURATION
// ═══════════════════════════════════════════════════════════════

const EXOTEL_CONFIG = {
  sid: process.env.EXOTEL_SID,                    // Account SID
  apiKey: process.env.EXOTEL_API_KEY,             // API Key
  apiToken: process.env.EXOTEL_API_TOKEN,         // API Token
  subdomain: process.env.EXOTEL_SUBDOMAIN || 'api.exotel.com',
  callerId: process.env.EXOTEL_CALLER_ID,         // Your Exotel number
  tollFreeNumber: process.env.EXOTEL_TOLL_FREE,   // Toll-free number (1800-XXX-XXXX)
  appId: process.env.EXOTEL_APP_ID,               // IVR App ID
  webhookUrl: process.env.API_URL || 'http://localhost:5000'
};

// IVR Menu Configuration (Hindi)
const IVR_MENU = {
  '1': { 
    category: 'WATER_SUPPLY', 
    department: 'WATER',
    hindi: 'पानी की समस्या',
    english: 'Water Supply',
    prompt: 'पानी से जुड़ी अपनी समस्या बोलें'
  },
  '2': { 
    category: 'ELECTRICITY', 
    department: 'ELECTRICAL',
    hindi: 'बिजली की समस्या',
    english: 'Electricity',
    prompt: 'बिजली से जुड़ी अपनी समस्या बोलें'
  },
  '3': { 
    category: 'ROADS', 
    department: 'PWD',
    hindi: 'सड़क की समस्या',
    english: 'Roads',
    prompt: 'सड़क से जुड़ी अपनी समस्या बोलें'
  },
  '4': { 
    category: 'SANITATION', 
    department: 'SANITATION',
    hindi: 'सफाई की समस्या',
    english: 'Sanitation',
    prompt: 'सफाई से जुड़ी अपनी समस्या बोलें'
  },
  '5': { 
    category: 'GARBAGE', 
    department: 'HEALTH',
    hindi: 'कचरा की समस्या',
    english: 'Garbage',
    prompt: 'कचरा से जुड़ी अपनी समस्या बोलें'
  },
  '0': { 
    category: 'OTHER', 
    department: 'OTHER',
    hindi: 'अन्य समस्या',
    english: 'Other',
    prompt: 'अपनी समस्या विस्तार से बोलें'
  }
};

// SMS Templates (Hindi)
const SMS_TEMPLATES = {
  complaint_registered: (id, category) => 
    `CitySamadhan: Shikayat darj hui!\nID: ${id}\nCategory: ${category}\nTrack: citysamadhan.gov.in/track/${id}`,
  
  complaint_registered_hindi: (id, categoryHindi) => 
    `सिटी समाधान: शिकायत दर्ज!\nID: ${id}\nश्रेणी: ${categoryHindi}\nट्रैक: citysamadhan.gov.in/track/${id}`,
  
  status_update: (id, status) =>
    `CitySamadhan: Shikayat ${id} ki sthiti: ${status}`,
  
  otp: (otp) =>
    `CitySamadhan: Aapka OTP hai ${otp}. 5 minute me expire hoga.`,
  
  ivr_menu: () =>
    `CitySamadhan: Shikayat ke liye 1800-XXX-XXXX par call karein. 1=Paani 2=Bijli 3=Sadak 4=Safai 5=Kachra`
};

// ═══════════════════════════════════════════════════════════════
// EXOTEL API HELPER
// ═══════════════════════════════════════════════════════════════

/**
 * Get Exotel API authentication header
 */
function getAuthHeader() {
  const credentials = Buffer.from(
    `${EXOTEL_CONFIG.apiKey}:${EXOTEL_CONFIG.apiToken}`
  ).toString('base64');
  
  return {
    'Authorization': `Basic ${credentials}`,
    'Content-Type': 'application/x-www-form-urlencoded'
  };
}

/**
 * Check if Exotel is configured
 */
function isConfigured() {
  return !!(EXOTEL_CONFIG.sid && EXOTEL_CONFIG.apiKey && EXOTEL_CONFIG.apiToken);
}

/**
 * Get Exotel base URL
 */
function getBaseUrl() {
  return `https://${EXOTEL_CONFIG.subdomain}/v1/Accounts/${EXOTEL_CONFIG.sid}`;
}

// ═══════════════════════════════════════════════════════════════
// SMS FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Send SMS via Exotel
 * @param {string} to - Recipient phone number (10 digits)
 * @param {string} message - SMS message
 * @param {string} priority - 'normal' or 'high'
 */
async function sendSMS(to, message, priority = 'normal') {
  try {
    const normalizedPhone = normalizePhone(to);
    
    if (!normalizedPhone) {
      console.error('❌ Invalid phone number:', to);
      return { success: false, error: 'Invalid phone number' };
    }
    
    // Mock mode if not configured
    if (!isConfigured()) {
      console.log('📱 [MOCK SMS] To:', normalizedPhone);
      console.log('📝 Message:', message);
      return {
        success: true,
        mockMode: true,
        phone: normalizedPhone,
        message: 'SMS logged (Exotel not configured)'
      };
    }
    
    // Exotel SMS API
    const url = `${getBaseUrl()}/Sms/send`;
    
    const params = new URLSearchParams({
      From: EXOTEL_CONFIG.callerId,
      To: normalizedPhone,
      Body: message,
      Priority: priority,
      EncodingType: 'unicode'  // For Hindi support
    });
    
    console.log('📤 Sending SMS via Exotel to:', normalizedPhone);
    
    const response = await axios.post(url, params.toString(), {
      headers: getAuthHeader(),
      timeout: 10000
    });
    
    console.log('✅ Exotel SMS Response:', response.data);
    
    return {
      success: true,
      sid: response.data.SMSMessage?.Sid,
      status: response.data.SMSMessage?.Status,
      provider: 'exotel'
    };
    
  } catch (error) {
    console.error('❌ Exotel SMS Error:', error.response?.data || error.message);
    return {
      success: false,
      error: error.response?.data?.RestException?.Message || error.message
    };
  }
}

/**
 * Send bulk SMS
 * @param {string[]} phones - Array of phone numbers
 * @param {string} message - SMS message
 */
async function sendBulkSMS(phones, message) {
  const results = [];
  
  for (const phone of phones) {
    const result = await sendSMS(phone, message);
    results.push({ phone, ...result });
    
    // Rate limiting - 10 SMS per second max
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  return {
    success: true,
    total: phones.length,
    sent: results.filter(r => r.success).length,
    failed: results.filter(r => !r.success).length,
    results
  };
}

/**
 * Send OTP via Exotel
 */
async function sendOTP(phone, otp) {
  const message = SMS_TEMPLATES.otp(otp);
  return await sendSMS(phone, message, 'high');
}

/**
 * Send complaint confirmation SMS
 */
async function sendComplaintConfirmation(phone, complaintId, category, isHindi = true) {
  const categoryText = isHindi 
    ? (IVR_MENU[Object.keys(IVR_MENU).find(k => IVR_MENU[k].category === category)]?.hindi || category)
    : category;
  
  const message = isHindi 
    ? SMS_TEMPLATES.complaint_registered_hindi(complaintId, categoryText)
    : SMS_TEMPLATES.complaint_registered(complaintId, categoryText);
  
  return await sendSMS(phone, message);
}

/**
 * Send status update SMS
 */
async function sendStatusUpdate(phone, complaintId, status) {
  const statusHindi = {
    'pending': 'लंबित',
    'assigned': 'सौंपा गया',
    'in_progress': 'कार्य जारी',
    'resolved': 'हल हो गया',
    'closed': 'बंद'
  };
  
  const message = SMS_TEMPLATES.status_update(complaintId, statusHindi[status] || status);
  return await sendSMS(phone, message);
}

// ═══════════════════════════════════════════════════════════════
// VOICE CALL FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Make outbound call with IVR
 * @param {string} to - Phone number to call
 * @param {string} appId - Exotel App ID (IVR flow)
 */
async function makeCall(to, appId = null) {
  try {
    const normalizedPhone = normalizePhone(to);
    
    if (!isConfigured()) {
      console.log('📞 [MOCK CALL] To:', normalizedPhone);
      return { success: true, mockMode: true };
    }
    
    const url = `${getBaseUrl()}/Calls/connect`;
    
    const params = new URLSearchParams({
      From: EXOTEL_CONFIG.callerId,
      To: normalizedPhone,
      CallerId: EXOTEL_CONFIG.callerId,
      Url: appId || EXOTEL_CONFIG.appId || `${EXOTEL_CONFIG.webhookUrl}/api/ivr/welcome`,
      CallType: 'trans',  // Transactional
      TimeLimit: 300,     // 5 minutes max
      Record: 'true'
    });
    
    const response = await axios.post(url, params.toString(), {
      headers: getAuthHeader(),
      timeout: 15000
    });
    
    return {
      success: true,
      callSid: response.data.Call?.Sid,
      status: response.data.Call?.Status,
      provider: 'exotel'
    };
    
  } catch (error) {
    console.error('❌ Exotel Call Error:', error.response?.data || error.message);
    return {
      success: false,
      error: error.response?.data?.RestException?.Message || error.message
    };
  }
}

/**
 * Get call details
 */
async function getCallDetails(callSid) {
  try {
    if (!isConfigured()) {
      return { success: false, error: 'Exotel not configured' };
    }
    
    const url = `${getBaseUrl()}/Calls/${callSid}`;
    
    const response = await axios.get(url, {
      headers: getAuthHeader()
    });
    
    return {
      success: true,
      call: response.data.Call
    };
    
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Get recording URL for a call
 */
async function getRecordingUrl(callSid) {
  try {
    const callDetails = await getCallDetails(callSid);
    
    if (callDetails.success && callDetails.call?.RecordingUrl) {
      return {
        success: true,
        recordingUrl: callDetails.call.RecordingUrl
      };
    }
    
    return { success: false, error: 'Recording not found' };
    
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ═══════════════════════════════════════════════════════════════
// IVR RESPONSE GENERATORS (ExoML/TwiML)
// ═══════════════════════════════════════════════════════════════

/**
 * Generate welcome IVR response
 */
function generateWelcomeResponse() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Play>https://your-server.com/audio/welcome.mp3</Play>
  <Gather action="${EXOTEL_CONFIG.webhookUrl}/api/ivr/handle-input" method="POST" numDigits="1" timeout="10">
    <Say voice="female" language="hi-IN">
      सिटी समाधान में आपका स्वागत है।
      शिकायत दर्ज करने के लिए:
      पानी के लिए 1 दबाएं।
      बिजली के लिए 2 दबाएं।
      सड़क के लिए 3 दबाएं।
      सफाई के लिए 4 दबाएं।
      कचरे के लिए 5 दबाएं।
      अन्य समस्या के लिए 0 दबाएं।
    </Say>
  </Gather>
  <Say voice="female" language="hi-IN">
    कोई इनपुट नहीं मिला। कृपया दोबारा कॉल करें।
  </Say>
</Response>`;
}

/**
 * Generate recording prompt response
 */
function generateRecordingPrompt(category) {
  const menuOption = IVR_MENU[category] || IVR_MENU['0'];
  
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="female" language="hi-IN">
    ${menuOption.hindi} चुना गया।
    कृपया बीप के बाद अपनी समस्या और जगह का नाम बोलें।
    बोलने के बाद हैश बटन दबाएं।
  </Say>
  <Record 
    action="${EXOTEL_CONFIG.webhookUrl}/api/ivr/handle-recording" 
    method="POST"
    maxLength="120"
    playBeep="true"
    finishOnKey="#"
    timeout="5"
  />
  <Say voice="female" language="hi-IN">
    कोई रिकॉर्डिंग नहीं मिली। कृपया दोबारा कॉल करें।
  </Say>
</Response>`;
}

/**
 * Generate confirmation response
 */
function generateConfirmationResponse(complaintId) {
  // Spell out the complaint ID for clarity
  const spelledId = complaintId.split('').join(' ');
  
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="female" language="hi-IN">
    धन्यवाद। आपकी शिकायत दर्ज हो गई है।
    आपका शिकायत नंबर है: ${spelledId}
    आपको SMS द्वारा पुष्टि भेजी जाएगी।
    सिटी समाधान का उपयोग करने के लिए धन्यवाद।
  </Say>
  <Hangup />
</Response>`;
}

/**
 * Generate error response
 */
function generateErrorResponse() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="female" language="hi-IN">
    क्षमा करें, कुछ गलत हो गया। कृपया कुछ देर बाद दोबारा कॉल करें।
  </Say>
  <Hangup />
</Response>`;
}

/**
 * Generate invalid input response
 */
function generateInvalidInputResponse() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="female" language="hi-IN">
    गलत विकल्प। कृपया 1 से 5 के बीच कोई नंबर दबाएं।
  </Say>
  <Redirect>${EXOTEL_CONFIG.webhookUrl}/api/ivr/welcome</Redirect>
</Response>`;
}

// ═══════════════════════════════════════════════════════════════
// UTILITY FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Normalize phone number to 10-digit format
 */
function normalizePhone(phone) {
  if (!phone) return null;
  
  // Remove all non-digits
  let cleaned = phone.toString().replace(/\D/g, '');
  
  // Handle various formats
  if (cleaned.startsWith('91') && cleaned.length === 12) {
    cleaned = cleaned.slice(2);
  }
  if (cleaned.startsWith('0') && cleaned.length === 11) {
    cleaned = cleaned.slice(1);
  }
  
  // Validate 10 digits starting with 6-9
  if (cleaned.length !== 10 || !/^[6-9]/.test(cleaned)) {
    return null;
  }
  
  return cleaned;
}

/**
 * Format phone to +91 format
 */
function formatPhoneE164(phone) {
  const normalized = normalizePhone(phone);
  return normalized ? `+91${normalized}` : null;
}

/**
 * Extract location from Hindi/English text
 */
function extractLocation(text) {
  if (!text) return { raw: 'Not specified' };
  
  const result = { raw: text, area: null, wardNumber: null };
  
  // Ward patterns
  const patterns = [
    /(?:ward|वार्ड|वॉर्ड)\s*(?:no\.?|number|नंबर|नम्बर)?\s*(\d+)/i,
    /(?:sector|सेक्टर)\s*(\d+)/i,
    /(?:mohalla|मोहल्ला|मुहल्ला)\s+([^\s,।]+)/i,
    /(?:colony|कॉलोनी)\s+([^\s,।]+)/i,
    /(?:area|एरिया|इलाका|क्षेत्र)\s+([^\s,।]+)/i
  ];
  
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      if (/^\d+$/.test(match[1])) {
        result.wardNumber = match[1];
        result.area = `Ward ${match[1]}`;
      } else {
        result.area = match[1];
      }
      break;
    }
  }
  
  return result;
}

/**
 * Check Exotel account balance
 */
async function checkBalance() {
  try {
    if (!isConfigured()) {
      return { success: false, error: 'Exotel not configured' };
    }
    
    // Exotel doesn't have a direct balance API
    // Check via account details
    const url = `${getBaseUrl()}`;
    
    const response = await axios.get(url, {
      headers: getAuthHeader()
    });
    
    return {
      success: true,
      account: response.data.Account
    };
    
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Get SMS delivery status
 */
async function getSMSStatus(smsSid) {
  try {
    if (!isConfigured()) {
      return { success: false, error: 'Exotel not configured' };
    }
    
    const url = `${getBaseUrl()}/SMS/Messages/${smsSid}`;
    
    const response = await axios.get(url, {
      headers: getAuthHeader()
    });
    
    return {
      success: true,
      status: response.data.SMSMessage?.Status,
      details: response.data.SMSMessage
    };
    
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ═══════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════

export default {
  // SMS
  sendSMS,
  sendBulkSMS,
  sendOTP,
  sendComplaintConfirmation,
  sendStatusUpdate,
  getSMSStatus,
  
  // Voice
  makeCall,
  getCallDetails,
  getRecordingUrl,
  
  // IVR Responses
  generateWelcomeResponse,
  generateRecordingPrompt,
  generateConfirmationResponse,
  generateErrorResponse,
  generateInvalidInputResponse,
  
  // Utilities
  normalizePhone,
  formatPhoneE164,
  extractLocation,
  checkBalance,
  isConfigured,
  
  // Config
  IVR_MENU,
  SMS_TEMPLATES,
  EXOTEL_CONFIG
};

export {
  sendSMS,
  sendBulkSMS,
  sendOTP,
  sendComplaintConfirmation,
  sendStatusUpdate,
  makeCall,
  getCallDetails,
  getRecordingUrl,
  generateWelcomeResponse,
  generateRecordingPrompt,
  generateConfirmationResponse,
  generateErrorResponse,
  generateInvalidInputResponse,
  normalizePhone,
  formatPhoneE164,
  extractLocation,
  checkBalance,
  isConfigured,
  IVR_MENU,
  SMS_TEMPLATES
};
