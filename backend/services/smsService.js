import SMSComplaint from '../models/SMSComplaint.js';
import fast2smsService from './fast2smsService.js';

/**
 * SMS Service - Parse SMS & Create Complaints
 * For basic keypad phones (Nokia, Samsung - no smartphone)
 * 
 * Keywords (Hindi + English):
 * - WATER / PAANI (पानी) → Water Supply
 * - SAFAI (सफाई) → Sanitation
 * - ROAD / SADAK (सड़क) → Roads
 * - LIGHT / BIJLI (बिजली) → Electricity
 * - NALI (नाली) → Drainage
 * - GARBAGE / KACHRA (कचरा) → Garbage
 */

// ═══════════════════════════════════════════════════════════════
// KEYWORD MAPPINGS (Hindi + English)
// ═══════════════════════════════════════════════════════════════
const KEYWORD_MAPPING = {
  // Water Supply
  'WATER': { category: 'WATER_SUPPLY', department: 'WATER', keyword: 'WATER' },
  'PAANI': { category: 'WATER_SUPPLY', department: 'WATER', keyword: 'PAANI' },
  'पानी': { category: 'WATER_SUPPLY', department: 'WATER', keyword: 'PAANI' },
  'JAL': { category: 'WATER_SUPPLY', department: 'WATER', keyword: 'WATER' },
  'जल': { category: 'WATER_SUPPLY', department: 'WATER', keyword: 'WATER' },
  
  // Sanitation
  'SAFAI': { category: 'SANITATION', department: 'SANITATION', keyword: 'SAFAI' },
  'सफाई': { category: 'SANITATION', department: 'SANITATION', keyword: 'SAFAI' },
  'CLEAN': { category: 'SANITATION', department: 'SANITATION', keyword: 'SAFAI' },
  
  // Roads
  'ROAD': { category: 'ROADS', department: 'PWD', keyword: 'ROAD' },
  'SADAK': { category: 'ROADS', department: 'PWD', keyword: 'SADAK' },
  'सड़क': { category: 'ROADS', department: 'PWD', keyword: 'SADAK' },
  
  // Electricity
  'LIGHT': { category: 'ELECTRICITY', department: 'ELECTRICAL', keyword: 'LIGHT' },
  'BIJLI': { category: 'ELECTRICITY', department: 'ELECTRICAL', keyword: 'BIJLI' },
  'बिजली': { category: 'ELECTRICITY', department: 'ELECTRICAL', keyword: 'BIJLI' },
  
  // Drainage
  'NALI': { category: 'DRAINAGE', department: 'SANITATION', keyword: 'NALI' },
  'नाली': { category: 'DRAINAGE', department: 'SANITATION', keyword: 'NALI' },
  'DRAIN': { category: 'DRAINAGE', department: 'SANITATION', keyword: 'NALI' },
  
  // Garbage
  'GARBAGE': { category: 'GARBAGE', department: 'HEALTH', keyword: 'GARBAGE' },
  'KACHRA': { category: 'GARBAGE', department: 'HEALTH', keyword: 'KACHRA' },
  'कचरा': { category: 'GARBAGE', department: 'HEALTH', keyword: 'KACHRA' }
};

// IVR Menu options (for missed call flow)
const IVR_MENU_MAPPING = {
  '1': { category: 'WATER_SUPPLY', department: 'WATER', keyword: 'PAANI' },
  '2': { category: 'SANITATION', department: 'SANITATION', keyword: 'SAFAI' },
  '3': { category: 'ROADS', department: 'PWD', keyword: 'SADAK' },
  '4': { category: 'ELECTRICITY', department: 'ELECTRICAL', keyword: 'BIJLI' },
  '5': { category: 'GARBAGE', department: 'HEALTH', keyword: 'KACHRA' }
};

// Hindi SMS templates
const SMS_TEMPLATES = {
  complaint_registered: (id, category) => 
    `✅ शिकायत दर्ज!\n\nID: ${id}\nश्रेणी: ${getCategoryHindi(category)}\n\nट्रैक करें:\ncitysamadhan.gov.in/track/${id}\n\n- CitySamadhan`,
  
  complaint_registered_en: (id, category) =>
    `✅ Complaint Registered!\n\nID: ${id}\nCategory: ${category}\n\nTrack: citysamadhan.gov.in/track/${id}\n\n- CitySamadhan`,
  
  ivr_menu: () =>
    `📞 CitySamadhan में आपका स्वागत है!\n\nशिकायत दर्ज करें - Reply करें:\n1 = पानी 💧\n2 = सफाई 🧹\n3 = सड़क 🛣️\n4 = बिजली 💡\n5 = कचरा 🗑️\n\nसंख्या भेजें`,
  
  ask_location: (category) =>
    `✅ ${getCategoryHindi(category)} चुना गया\n\nअब अपना Area/Ward भेजें\nजैसे: Sector5 या Ward7\n\nReply करें`,
  
  invalid_keyword: () =>
    `❌ गलत keyword!\n\nसही तरीके से भेजें:\nWATER Sector5\nया\nPAANI Ward7\n\n1=पानी 2=सफाई 3=सड़क 4=बिजली 5=कचरा`,
  
  status_update: (id, status) =>
    `📋 शिकायत अपडेट\n\nID: ${id}\nस्थिति: ${getStatusHindi(status)}\n\n- CitySamadhan`
};

// Category Hindi names
function getCategoryHindi(category) {
  const map = {
    'WATER_SUPPLY': 'पानी की समस्या',
    'SANITATION': 'सफाई',
    'ROADS': 'सड़क',
    'ELECTRICITY': 'बिजली',
    'DRAINAGE': 'नाली',
    'GARBAGE': 'कचरा',
    'OTHER': 'अन्य'
  };
  return map[category] || category;
}

// Status Hindi names
function getStatusHindi(status) {
  const map = {
    'pending': 'लंबित ⏳',
    'assigned': 'सौंपा गया 👤',
    'in_progress': 'कार्य जारी 🔄',
    'resolved': 'हल हो गया ✅',
    'closed': 'बंद 📁'
  };
  return map[status] || status;
}

// ═══════════════════════════════════════════════════════════════
// MAIN SMS PARSER
// ═══════════════════════════════════════════════════════════════

/**
 * Parse incoming SMS and extract keyword + location
 * @param {string} smsBody - Full SMS text
 * @returns {Object} { keyword, category, department, location, isValid }
 */
export function parseSMS(smsBody) {
  if (!smsBody || typeof smsBody !== 'string') {
    return { isValid: false, error: 'Empty SMS body' };
  }
  
  const text = smsBody.trim().toUpperCase();
  const words = text.split(/\s+/);
  
  // Try to find keyword in first word
  const firstWord = words[0];
  const mapping = KEYWORD_MAPPING[firstWord] || KEYWORD_MAPPING[smsBody.trim().split(/\s+/)[0]];
  
  if (!mapping) {
    // Check if it's an IVR number (1-5)
    if (/^[1-5]$/.test(firstWord)) {
      const ivrMapping = IVR_MENU_MAPPING[firstWord];
      return {
        isValid: true,
        isIVRResponse: true,
        keyword: ivrMapping.keyword,
        category: ivrMapping.category,
        department: ivrMapping.department,
        location: words.slice(1).join(' ') || null
      };
    }
    
    return { isValid: false, error: 'Unknown keyword' };
  }
  
  // Extract location (everything after keyword)
  const locationText = words.slice(1).join(' ');
  const location = parseLocation(locationText);
  
  return {
    isValid: true,
    keyword: mapping.keyword,
    category: mapping.category,
    department: mapping.department,
    location: location
  };
}

/**
 * Parse location from SMS text
 * Extracts: Sector5, Ward7, वार्ड 10, etc.
 */
function parseLocation(text) {
  if (!text) return null;
  
  const result = {
    raw: text,
    area: null,
    wardNumber: null
  };
  
  // Extract ward number patterns
  const wardPatterns = [
    /(?:ward|वार्ड|WARD)\s*(?:no\.?|number|नंबर)?\s*(\d+)/i,
    /(?:sector|सेक्टर|SECTOR)\s*(\d+)/i,
    /(\d+)\s*(?:no\.?|नंबर)?/
  ];
  
  for (const pattern of wardPatterns) {
    const match = text.match(pattern);
    if (match) {
      result.wardNumber = match[1];
      break;
    }
  }
  
  // Clean area name
  result.area = text
    .replace(/(?:ward|वार्ड|sector|सेक्टर)\s*/gi, '')
    .replace(/\d+/g, '')
    .replace(/\s+/g, ' ')
    .trim() || text;
  
  if (result.wardNumber) {
    result.area = `Ward ${result.wardNumber}`;
  }
  
  return result;
}

// ═══════════════════════════════════════════════════════════════
// CREATE COMPLAINT FROM SMS
// ═══════════════════════════════════════════════════════════════

/**
 * Create complaint from parsed SMS
 * @param {string} phone - Sender phone number
 * @param {string} smsBody - Full SMS body
 * @param {string} source - 'sms' or 'missed_call'
 */
export async function createComplaintFromSMS(phone, smsBody, source = 'sms') {
  try {
    // Normalize phone number
    const normalizedPhone = normalizePhoneNumber(phone);
    
    // Parse SMS
    const parsed = parseSMS(smsBody);
    
    if (!parsed.isValid) {
      // Send help message
      await fast2smsService.sendSMS(
        normalizedPhone,
        SMS_TEMPLATES.invalid_keyword()
      );
      
      return {
        success: false,
        error: parsed.error,
        helpSent: true
      };
    }
    
    // Check if location is missing
    if (!parsed.location && source === 'sms') {
      // Create pending complaint awaiting location
      const complaint = new SMSComplaint({
        phone: normalizedPhone,
        smsKeyword: parsed.keyword,
        category: parsed.category,
        departmentCode: parsed.department,
        rawSmsBody: smsBody,
        source: source,
        conversationState: 'awaiting_location',
        location: { raw: 'Awaiting' }
      });
      
      await complaint.save();
      
      // Ask for location
      await fast2smsService.sendSMS(
        normalizedPhone,
        SMS_TEMPLATES.ask_location(parsed.category)
      );
      
      return {
        success: true,
        complaintId: complaint.complaintId,
        status: 'awaiting_location',
        message: 'Location requested'
      };
    }
    
    // Create complete complaint
    const complaint = new SMSComplaint({
      phone: normalizedPhone,
      smsKeyword: parsed.keyword,
      category: parsed.category,
      departmentCode: parsed.department,
      location: parsed.location || { raw: 'Not specified' },
      rawSmsBody: smsBody,
      source: source,
      conversationState: 'completed'
    });
    
    await complaint.save();
    
    // Send confirmation SMS
    const confirmationSMS = SMS_TEMPLATES.complaint_registered(
      complaint.complaintId,
      parsed.category
    );
    
    const smsResult = await fast2smsService.sendSMS(normalizedPhone, confirmationSMS);
    
    // Track SMS reply
    complaint.smsReplies.push({
      message: confirmationSMS,
      sentAt: new Date(),
      status: smsResult.success ? 'sent' : 'failed',
      fast2smsId: smsResult.requestId
    });
    await complaint.save();
    
    console.log(`✅ SMS Complaint Created: ${complaint.complaintId} from ${normalizedPhone}`);
    
    return {
      success: true,
      complaintId: complaint.complaintId,
      category: parsed.category,
      location: parsed.location,
      smsSent: smsResult.success
    };
    
  } catch (error) {
    console.error('❌ Error creating SMS complaint:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

// ═══════════════════════════════════════════════════════════════
// MISSED CALL IVR HANDLER
// ═══════════════════════════════════════════════════════════════

/**
 * Handle missed call - Send IVR menu via SMS
 * @param {string} phone - Caller phone number
 */
export async function handleMissedCall(phone) {
  try {
    const normalizedPhone = normalizePhoneNumber(phone);
    
    // Check if user has pending conversation
    const pendingComplaint = await SMSComplaint.findOne({
      phone: normalizedPhone,
      conversationState: { $in: ['awaiting_category', 'awaiting_location'] }
    }).sort({ createdAt: -1 });
    
    if (pendingComplaint) {
      // Resume conversation based on state
      if (pendingComplaint.conversationState === 'awaiting_location') {
        await fast2smsService.sendSMS(
          normalizedPhone,
          SMS_TEMPLATES.ask_location(pendingComplaint.category)
        );
        return { success: true, action: 'resumed_location' };
      }
    }
    
    // Create new IVR session
    const complaint = new SMSComplaint({
      phone: normalizedPhone,
      smsKeyword: 'OTHER',
      category: 'OTHER',
      departmentCode: 'OTHER',
      rawSmsBody: 'MISSED_CALL',
      source: 'missed_call',
      conversationState: 'awaiting_category',
      location: { raw: 'Awaiting' }
    });
    
    await complaint.save();
    
    // Send IVR menu
    const result = await fast2smsService.sendSMS(
      normalizedPhone,
      SMS_TEMPLATES.ivr_menu()
    );
    
    console.log(`📞 Missed call IVR sent to ${normalizedPhone}`);
    
    return {
      success: true,
      complaintId: complaint.complaintId,
      action: 'ivr_menu_sent',
      smsSent: result.success
    };
    
  } catch (error) {
    console.error('❌ Error handling missed call:', error);
    return { success: false, error: error.message };
  }
}

// ═══════════════════════════════════════════════════════════════
// CONTINUE CONVERSATION (IVR Flow)
// ═══════════════════════════════════════════════════════════════

/**
 * Handle IVR conversation continuation
 * When user replies with category number or location
 */
export async function handleIVRReply(phone, smsBody) {
  const normalizedPhone = normalizePhoneNumber(phone);
  
  // Find pending conversation
  const pendingComplaint = await SMSComplaint.findOne({
    phone: normalizedPhone,
    conversationState: { $in: ['awaiting_category', 'awaiting_location'] }
  }).sort({ createdAt: -1 });
  
  if (!pendingComplaint) {
    // No pending conversation - treat as new SMS
    return createComplaintFromSMS(phone, smsBody, 'sms');
  }
  
  const text = smsBody.trim();
  
  // State: Awaiting category (user should reply 1-5)
  if (pendingComplaint.conversationState === 'awaiting_category') {
    const ivrMapping = IVR_MENU_MAPPING[text];
    
    if (!ivrMapping) {
      // Invalid response - resend menu
      await fast2smsService.sendSMS(normalizedPhone, SMS_TEMPLATES.ivr_menu());
      return { success: false, error: 'Invalid category', menuResent: true };
    }
    
    // Update complaint with category
    pendingComplaint.smsKeyword = ivrMapping.keyword;
    pendingComplaint.category = ivrMapping.category;
    pendingComplaint.departmentCode = ivrMapping.department;
    pendingComplaint.conversationState = 'awaiting_location';
    await pendingComplaint.save();
    
    // Ask for location
    await fast2smsService.sendSMS(
      normalizedPhone,
      SMS_TEMPLATES.ask_location(ivrMapping.category)
    );
    
    return {
      success: true,
      complaintId: pendingComplaint.complaintId,
      status: 'awaiting_location'
    };
  }
  
  // State: Awaiting location
  if (pendingComplaint.conversationState === 'awaiting_location') {
    const location = parseLocation(text);
    
    // Complete the complaint
    pendingComplaint.location = location;
    pendingComplaint.conversationState = 'completed';
    pendingComplaint.rawSmsBody += ` | Location: ${text}`;
    await pendingComplaint.save();
    
    // Send confirmation
    await fast2smsService.sendSMS(
      normalizedPhone,
      SMS_TEMPLATES.complaint_registered(pendingComplaint.complaintId, pendingComplaint.category)
    );
    
    console.log(`✅ IVR Complaint Completed: ${pendingComplaint.complaintId}`);
    
    return {
      success: true,
      complaintId: pendingComplaint.complaintId,
      category: pendingComplaint.category,
      location: location,
      status: 'completed'
    };
  }
  
  return { success: false, error: 'Unknown conversation state' };
}

// ═══════════════════════════════════════════════════════════════
// UTILITY FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Normalize phone number to +91XXXXXXXXXX format
 */
function normalizePhoneNumber(phone) {
  if (!phone) return phone;
  
  // Remove all non-digits
  let cleaned = phone.replace(/\D/g, '');
  
  // Handle various formats
  if (cleaned.startsWith('91') && cleaned.length === 12) {
    return '+' + cleaned;
  }
  if (cleaned.length === 10) {
    return '+91' + cleaned;
  }
  if (cleaned.startsWith('0') && cleaned.length === 11) {
    return '+91' + cleaned.slice(1);
  }
  
  return phone.startsWith('+') ? phone : '+' + cleaned;
}

/**
 * Get complaint status by phone
 */
export async function getComplaintsByPhone(phone) {
  const normalizedPhone = normalizePhoneNumber(phone);
  
  const complaints = await SMSComplaint.find({ phone: normalizedPhone })
    .sort({ createdAt: -1 })
    .limit(5);
  
  return complaints;
}

/**
 * Send status update SMS
 */
export async function sendStatusUpdate(complaintId, newStatus) {
  try {
    const complaint = await SMSComplaint.findOne({ complaintId });
    
    if (!complaint) {
      return { success: false, error: 'Complaint not found' };
    }
    
    complaint.status = newStatus;
    await complaint.save();
    
    // Send update SMS
    await fast2smsService.sendSMS(
      complaint.phone,
      SMS_TEMPLATES.status_update(complaintId, newStatus)
    );
    
    return { success: true, status: newStatus };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// Export all functions
export default {
  parseSMS,
  createComplaintFromSMS,
  handleMissedCall,
  handleIVRReply,
  getComplaintsByPhone,
  sendStatusUpdate,
  KEYWORD_MAPPING,
  IVR_MENU_MAPPING,
  SMS_TEMPLATES
};
