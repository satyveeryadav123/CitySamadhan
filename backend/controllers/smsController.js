import smsService from '../services/smsService.js';
import SMSComplaint from '../models/SMSComplaint.js';
import fast2smsService from '../services/fast2smsService.js';

/**
 * SMS Controller - Handle SMS Webhooks & API
 * For basic phones (no smartphone required)
 */

// ═══════════════════════════════════════════════════════════════
// INBOUND SMS WEBHOOK (Fast2SMS / MSG91)
// ═══════════════════════════════════════════════════════════════

/**
 * POST /api/sms/inbound
 * Webhook for incoming SMS from Fast2SMS
 * 
 * Expected payload:
 * - From: +919876543210
 * - Body: WATER Sector5 leakage
 * - MessageSid: unique message ID
 */
export const handleInboundSMS = async (req, res) => {
  try {
    console.log('📩 Incoming SMS Webhook:', req.body);
    
    // Extract from various provider formats
    const phone = req.body.From || req.body.from || req.body.sender || req.query.From;
    const smsBody = req.body.Body || req.body.body || req.body.message || req.query.Body;
    
    if (!phone || !smsBody) {
      return res.status(400).json({
        success: false,
        message: 'Missing phone or SMS body',
        received: { phone, smsBody }
      });
    }
    
    // Check if this is a reply to pending IVR conversation
    const pendingComplaint = await SMSComplaint.findOne({
      phone: { $regex: phone.replace(/\D/g, '').slice(-10) },
      conversationState: { $in: ['awaiting_category', 'awaiting_location'] }
    }).sort({ createdAt: -1 });
    
    let result;
    
    if (pendingComplaint) {
      // Continue IVR conversation
      result = await smsService.handleIVRReply(phone, smsBody);
    } else {
      // New SMS complaint
      result = await smsService.createComplaintFromSMS(phone, smsBody, 'sms');
    }
    
    // Respond quickly to webhook
    res.status(200).json({
      success: result.success,
      complaintId: result.complaintId,
      message: result.success ? 'SMS processed' : result.error
    });
    
  } catch (error) {
    console.error('❌ SMS Webhook Error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// ═══════════════════════════════════════════════════════════════
// MISSED CALL WEBHOOK
// ═══════════════════════════════════════════════════════════════

/**
 * POST /api/sms/missed-call
 * Webhook for missed calls (triggers IVR SMS menu)
 * 
 * Expected payload:
 * - From: +919876543210 (caller number)
 * - To: 9513XXXXXX (your dedicated number)
 */
export const handleMissedCall = async (req, res) => {
  try {
    console.log('📞 Missed Call Webhook:', req.body);
    
    const phone = req.body.From || req.body.from || req.body.caller || req.query.From;
    
    if (!phone) {
      return res.status(400).json({
        success: false,
        message: 'Missing caller phone number'
      });
    }
    
    const result = await smsService.handleMissedCall(phone);
    
    res.status(200).json({
      success: result.success,
      complaintId: result.complaintId,
      action: result.action,
      message: result.success ? 'IVR menu sent' : result.error
    });
    
  } catch (error) {
    console.error('❌ Missed Call Webhook Error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// ═══════════════════════════════════════════════════════════════
// SMS COMPLAINT MANAGEMENT
// ═══════════════════════════════════════════════════════════════

/**
 * GET /api/sms/complaints
 * Get all SMS complaints (admin)
 */
export const getAllSMSComplaints = async (req, res) => {
  try {
    const { status, phone, page = 1, limit = 20 } = req.query;
    
    const query = {};
    if (status) query.status = status;
    if (phone) query.phone = { $regex: phone.replace(/\D/g, '').slice(-10) };
    
    const complaints = await SMSComplaint.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    
    const total = await SMSComplaint.countDocuments(query);
    
    res.json({
      success: true,
      data: complaints,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
      }
    });
    
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * GET /api/sms/complaints/:complaintId
 * Get single SMS complaint by ID
 */
export const getSMSComplaintById = async (req, res) => {
  try {
    const { complaintId } = req.params;
    
    const complaint = await SMSComplaint.findOne({ complaintId });
    
    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found'
      });
    }
    
    res.json({ success: true, data: complaint });
    
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * GET /api/sms/track/:phone
 * Track complaints by phone number (for citizens)
 */
export const trackByPhone = async (req, res) => {
  try {
    const { phone } = req.params;
    
    const complaints = await smsService.getComplaintsByPhone(phone);
    
    res.json({
      success: true,
      count: complaints.length,
      data: complaints.map(c => ({
        complaintId: c.complaintId,
        category: c.category,
        status: c.status,
        location: c.location?.area || c.location?.raw,
        createdAt: c.createdAt
      }))
    });
    
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * PUT /api/sms/complaints/:complaintId/status
 * Update complaint status (sends SMS notification)
 */
export const updateComplaintStatus = async (req, res) => {
  try {
    const { complaintId } = req.params;
    const { status } = req.body;
    
    const validStatuses = ['pending', 'assigned', 'in_progress', 'resolved', 'closed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be: ${validStatuses.join(', ')}`
      });
    }
    
    const result = await smsService.sendStatusUpdate(complaintId, status);
    
    if (!result.success) {
      return res.status(404).json(result);
    }
    
    res.json({
      success: true,
      message: `Status updated to ${status}`,
      smsSent: true
    });
    
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ═══════════════════════════════════════════════════════════════
// TEST & DEBUG ENDPOINTS
// ═══════════════════════════════════════════════════════════════

/**
 * POST /api/sms/test/parse
 * Test SMS parsing without creating complaint
 */
export const testParseSMS = async (req, res) => {
  try {
    const { smsBody } = req.body;
    
    if (!smsBody) {
      return res.status(400).json({
        success: false,
        message: 'smsBody is required'
      });
    }
    
    const result = smsService.parseSMS(smsBody);
    
    res.json({
      success: true,
      input: smsBody,
      parsed: result
    });
    
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * POST /api/sms/test/send
 * Test SMS sending (development only)
 */
export const testSendSMS = async (req, res) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({
        success: false,
        message: 'Test endpoint disabled in production'
      });
    }
    
    const { phone, message } = req.body;
    
    if (!phone || !message) {
      return res.status(400).json({
        success: false,
        message: 'phone and message are required'
      });
    }
    
    const result = await fast2smsService.sendSMS(phone, message);
    
    res.json({
      success: result.success,
      result
    });
    
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * GET /api/sms/stats
 * Get SMS complaint statistics
 */
export const getSMSStats = async (req, res) => {
  try {
    const total = await SMSComplaint.countDocuments();
    const pending = await SMSComplaint.countDocuments({ status: 'pending' });
    const resolved = await SMSComplaint.countDocuments({ status: 'resolved' });
    const fromSMS = await SMSComplaint.countDocuments({ source: 'sms' });
    const fromMissedCall = await SMSComplaint.countDocuments({ source: 'missed_call' });
    
    // Category breakdown
    const byCategory = await SMSComplaint.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);
    
    res.json({
      success: true,
      stats: {
        total,
        pending,
        resolved,
        sources: {
          sms: fromSMS,
          missed_call: fromMissedCall
        },
        byCategory: byCategory.reduce((acc, c) => {
          acc[c._id] = c.count;
          return acc;
        }, {})
      }
    });
    
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * GET /api/sms/keywords
 * Get supported SMS keywords
 */
export const getKeywords = async (req, res) => {
  res.json({
    success: true,
    keywords: {
      'WATER / PAANI (पानी)': 'Water Supply Issues',
      'SAFAI (सफाई)': 'Sanitation & Cleaning',
      'ROAD / SADAK (सड़क)': 'Road Repair',
      'LIGHT / BIJLI (बिजली)': 'Electricity Issues',
      'NALI (नाली)': 'Drainage Problems',
      'GARBAGE / KACHRA (कचरा)': 'Garbage Collection'
    },
    ivrMenu: {
      '1': 'पानी (Water)',
      '2': 'सफाई (Sanitation)',
      '3': 'सड़क (Roads)',
      '4': 'बिजली (Electricity)',
      '5': 'कचरा (Garbage)'
    },
    examples: [
      'WATER Sector5 leakage',
      'PAANI Ward7',
      'SAFAI colony me kachra',
      'BIJLI light nahi aa rahi'
    ]
  });
};

export default {
  handleInboundSMS,
  handleMissedCall,
  getAllSMSComplaints,
  getSMSComplaintById,
  trackByPhone,
  updateComplaintStatus,
  testParseSMS,
  testSendSMS,
  getSMSStats,
  getKeywords
};
