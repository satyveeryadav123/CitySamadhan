import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Fast2SMS Service - Send SMS in India
 * ₹50 free credits = ~500 SMS for testing
 * 
 * Signup: https://www.fast2sms.com/
 * Get API Key from Dashboard → Dev API
 * 
 * Routes:
 * - Quick SMS (marketing/transactional)
 * - Bulk SMS
 * - OTP SMS (dedicated route)
 */

const FAST2SMS_API_KEY = process.env.FAST2SMS_API_KEY;
const FAST2SMS_BASE_URL = 'https://www.fast2sms.com/dev/bulkV2';

// Alternative providers (backup)
const PROVIDERS = {
  fast2sms: {
    baseUrl: 'https://www.fast2sms.com/dev/bulkV2',
    apiKey: process.env.FAST2SMS_API_KEY
  },
  msg91: {
    baseUrl: 'https://api.msg91.com/api/v5/flow',
    apiKey: process.env.MSG91_API_KEY
  },
  textlocal: {
    baseUrl: 'https://api.textlocal.in/send/',
    apiKey: process.env.TEXTLOCAL_API_KEY
  }
};

// ═══════════════════════════════════════════════════════════════
// FAST2SMS - PRIMARY PROVIDER
// ═══════════════════════════════════════════════════════════════

/**
 * Send SMS via Fast2SMS
 * @param {string} phone - Recipient phone (10 digits or +91XXXXXXXXXX)
 * @param {string} message - SMS message (Hindi/English supported)
 * @param {string} route - 'q' (quick), 'dlt' (DLT template)
 */
async function sendSMS(phone, message, route = 'q') {
  try {
    // Normalize phone number (remove +91, keep 10 digits)
    const normalizedPhone = normalizePhone(phone);
    
    if (!normalizedPhone) {
      console.error('❌ Invalid phone number:', phone);
      return { success: false, error: 'Invalid phone number' };
    }
    
    // Check if API key is configured
    if (!FAST2SMS_API_KEY) {
      console.warn('⚠️ FAST2SMS_API_KEY not configured. SMS not sent (development mode).');
      console.log('📱 Would send SMS to:', normalizedPhone);
      console.log('📝 Message:', message);
      
      return {
        success: true,
        mockMode: true,
        phone: normalizedPhone,
        message: 'SMS logged (API key not configured)'
      };
    }
    
    // Prepare request
    const payload = {
      route: route,
      message: message,
      language: detectLanguage(message), // 'hindi' or 'english'
      flash: 0,
      numbers: normalizedPhone
    };
    
    console.log('📤 Sending SMS via Fast2SMS:', {
      phone: normalizedPhone,
      messageLength: message.length,
      route: route
    });
    
    // Send request
    const response = await axios.post(FAST2SMS_BASE_URL, payload, {
      headers: {
        'authorization': FAST2SMS_API_KEY,
        'Content-Type': 'application/json'
      },
      timeout: 10000 // 10 second timeout
    });
    
    console.log('✅ Fast2SMS Response:', response.data);
    
    if (response.data.return === true) {
      return {
        success: true,
        requestId: response.data.request_id,
        message: response.data.message,
        provider: 'fast2sms'
      };
    } else {
      return {
        success: false,
        error: response.data.message || 'SMS sending failed',
        details: response.data
      };
    }
    
  } catch (error) {
    console.error('❌ Fast2SMS Error:', error.response?.data || error.message);
    
    // Try backup provider if primary fails
    return await sendViaMSG91(phone, message);
  }
}

// ═══════════════════════════════════════════════════════════════
// MSG91 - BACKUP PROVIDER
// ═══════════════════════════════════════════════════════════════

/**
 * Backup: Send SMS via MSG91
 */
async function sendViaMSG91(phone, message) {
  const apiKey = process.env.MSG91_API_KEY;
  
  if (!apiKey) {
    console.warn('⚠️ MSG91 not configured (backup unavailable)');
    return { success: false, error: 'No SMS provider configured' };
  }
  
  try {
    const normalizedPhone = normalizePhone(phone);
    
    const response = await axios.post('https://api.msg91.com/api/v2/sendsms', {
      sender: 'CITYSM',
      route: '4', // Transactional
      country: '91',
      sms: [{
        message: message,
        to: [normalizedPhone]
      }]
    }, {
      headers: {
        'authkey': apiKey,
        'Content-Type': 'application/json'
      }
    });
    
    return {
      success: response.data.type === 'success',
      requestId: response.data.request_id,
      provider: 'msg91'
    };
    
  } catch (error) {
    console.error('❌ MSG91 Error:', error.message);
    return { success: false, error: error.message };
  }
}

// ═══════════════════════════════════════════════════════════════
// OTP SENDING (Dedicated route)
// ═══════════════════════════════════════════════════════════════

/**
 * Send OTP via Fast2SMS OTP route
 * Uses Fast2SMS OTP API (faster delivery)
 */
async function sendOTP(phone, otp) {
  try {
    const normalizedPhone = normalizePhone(phone);
    
    if (!FAST2SMS_API_KEY) {
      console.log('📱 Mock OTP to', normalizedPhone, ':', otp);
      return { success: true, mockMode: true };
    }
    
    const response = await axios.get('https://www.fast2sms.com/dev/bulkV2', {
      params: {
        authorization: FAST2SMS_API_KEY,
        route: 'otp',
        variables_values: otp,
        flash: 0,
        numbers: normalizedPhone
      }
    });
    
    return {
      success: response.data.return === true,
      requestId: response.data.request_id
    };
    
  } catch (error) {
    console.error('❌ OTP Send Error:', error.message);
    return { success: false, error: error.message };
  }
}

// ═══════════════════════════════════════════════════════════════
// UTILITY FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Normalize phone to 10-digit format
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
  
  // Validate 10 digits
  if (cleaned.length !== 10) {
    return null;
  }
  
  // Validate starts with valid digit (6-9 for India)
  if (!/^[6-9]/.test(cleaned)) {
    return null;
  }
  
  return cleaned;
}

/**
 * Detect message language (for Fast2SMS)
 */
function detectLanguage(message) {
  // Check for Hindi Unicode characters
  const hindiPattern = /[\u0900-\u097F]/;
  return hindiPattern.test(message) ? 'hindi' : 'english';
}

/**
 * Get SMS delivery status
 */
async function getDeliveryStatus(requestId) {
  if (!FAST2SMS_API_KEY || !requestId) {
    return { success: false, error: 'Missing API key or request ID' };
  }
  
  try {
    const response = await axios.get('https://www.fast2sms.com/dev/delivery', {
      params: {
        authorization: FAST2SMS_API_KEY,
        request_id: requestId
      }
    });
    
    return {
      success: true,
      status: response.data
    };
    
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Check SMS balance/credits
 */
async function checkBalance() {
  if (!FAST2SMS_API_KEY) {
    return { success: false, error: 'API key not configured' };
  }
  
  try {
    const response = await axios.get('https://www.fast2sms.com/dev/wallet', {
      headers: {
        'authorization': FAST2SMS_API_KEY
      }
    });
    
    return {
      success: true,
      balance: response.data.wallet,
      currency: 'INR'
    };
    
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Send bulk SMS (for notifications)
 */
async function sendBulkSMS(phones, message) {
  const results = [];
  
  // Fast2SMS supports comma-separated numbers (max 1000)
  const normalizedPhones = phones
    .map(p => normalizePhone(p))
    .filter(p => p)
    .join(',');
  
  if (!normalizedPhones) {
    return { success: false, error: 'No valid phone numbers' };
  }
  
  return await sendSMS(normalizedPhones, message);
}

// Export all functions
export default {
  sendSMS,
  sendOTP,
  sendViaMSG91,
  getDeliveryStatus,
  checkBalance,
  sendBulkSMS,
  normalizePhone,
  detectLanguage
};

// Named exports for direct import
export {
  sendSMS,
  sendOTP,
  sendViaMSG91,
  getDeliveryStatus,
  checkBalance,
  sendBulkSMS,
  normalizePhone,
  detectLanguage
};
