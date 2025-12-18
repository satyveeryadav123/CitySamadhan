import express from 'express';
import exotelService from '../services/exotelService.js';
import SMSComplaint from '../models/SMSComplaint.js';

const router = express.Router();

/**
 * Exotel IVR Routes - Toll-Free Call Handling
 * 
 * Webhook Flow:
 * 1. User calls toll-free → /welcome
 * 2. User presses button → /handle-input
 * 3. User records complaint → /handle-recording
 * 4. Call ends → /status-callback
 * 
 * Configure in Exotel Dashboard:
 * - App URL: https://your-domain.com/api/ivr/welcome
 * - Status Callback: https://your-domain.com/api/ivr/status-callback
 */

// Store active IVR sessions
const ivrSessions = new Map();

// ═══════════════════════════════════════════════════════════════
// EXOTEL WEBHOOKS
// ═══════════════════════════════════════════════════════════════

/**
 * POST/GET /api/ivr/welcome
 * Called when user connects to toll-free number
 */
router.all('/welcome', (req, res) => {
  const data = { ...req.query, ...req.body };
  console.log('📞 Incoming Call:', data);
  
  const { CallSid, From, To, Direction } = data;
  
  // Store session
  if (CallSid) {
    ivrSessions.set(CallSid, {
      callSid: CallSid,
      callerNumber: From,
      tollFreeNumber: To,
      direction: Direction,
      startTime: new Date(),
      status: 'menu'
    });
  }
  
  // Return ExoML welcome menu
  res.type('application/xml');
  res.send(exotelService.generateWelcomeResponse());
});

/**
 * POST /api/ivr/handle-input
 * Called when user presses a DTMF digit
 */
router.post('/handle-input', (req, res) => {
  const data = { ...req.query, ...req.body };
  console.log('🔢 DTMF Input:', data);
  
  const { CallSid, digits, Digits, From } = data;
  const digit = digits || Digits || '0';
  
  // Update session
  const session = ivrSessions.get(CallSid) || {};
  session.selectedCategory = digit;
  session.status = 'recording';
  ivrSessions.set(CallSid, session);
  
  // Validate input
  if (!exotelService.IVR_MENU[digit]) {
    res.type('application/xml');
    return res.send(exotelService.generateInvalidInputResponse());
  }
  
  // Return recording prompt
  res.type('application/xml');
  res.send(exotelService.generateRecordingPrompt(digit));
});

/**
 * POST /api/ivr/handle-recording
 * Called when user finishes recording
 */
router.post('/handle-recording', async (req, res) => {
  const data = { ...req.query, ...req.body };
  console.log('🎙️ Recording Complete:', data);
  
  const { 
    CallSid, 
    RecordingUrl, 
    RecordingDuration,
    From,
    digits,
    Digits
  } = data;
  
  try {
    // Get session
    const session = ivrSessions.get(CallSid) || {};
    const category = digits || Digits || session.selectedCategory || '0';
    const menuOption = exotelService.IVR_MENU[category] || exotelService.IVR_MENU['0'];
    
    // Update session
    session.recordingUrl = RecordingUrl;
    session.recordingDuration = RecordingDuration;
    session.status = 'completed';
    
    // Create complaint
    const complaint = new SMSComplaint({
      phone: exotelService.formatPhoneE164(From || session.callerNumber),
      smsKeyword: menuOption.category.split('_')[0],
      category: menuOption.category,
      departmentCode: menuOption.department,
      location: { raw: 'Voice Recording - Location pending' },
      rawSmsBody: `[Voice Complaint] Recording: ${RecordingUrl || 'Processing...'}`,
      source: 'ivr',
      language: 'hi',
      conversationState: 'completed',
      metadata: {
        callSid: CallSid,
        recordingUrl: RecordingUrl,
        recordingDuration: RecordingDuration,
        ivrCategory: category,
        needsTranscription: true
      }
    });
    
    await complaint.save();
    
    session.complaintId = complaint.complaintId;
    ivrSessions.set(CallSid, session);
    
    console.log(`✅ IVR Complaint Created: ${complaint.complaintId}`);
    
    // Send confirmation SMS (async)
    exotelService.sendComplaintConfirmation(
      From || session.callerNumber,
      complaint.complaintId,
      menuOption.category,
      true
    ).catch(err => console.error('SMS Error:', err));
    
    // Return voice confirmation
    res.type('application/xml');
    res.send(exotelService.generateConfirmationResponse(complaint.complaintId));
    
  } catch (error) {
    console.error('❌ IVR Recording Error:', error);
    res.type('application/xml');
    res.send(exotelService.generateErrorResponse());
  }
});

/**
 * POST /api/ivr/status-callback
 * Called when call status changes
 */
router.post('/status-callback', async (req, res) => {
  const data = { ...req.query, ...req.body };
  console.log('📊 Call Status Update:', data);
  
  const { CallSid, Status, Duration, RecordingUrl } = data;
  
  // Update session
  const session = ivrSessions.get(CallSid);
  if (session) {
    session.callStatus = Status;
    session.callDuration = Duration;
    session.endTime = new Date();
    
    // Update recording URL if available
    if (RecordingUrl && session.complaintId) {
      try {
        await SMSComplaint.findOneAndUpdate(
          { complaintId: session.complaintId },
          { 
            $set: { 
              'metadata.recordingUrl': RecordingUrl,
              'metadata.callDuration': Duration,
              'metadata.callStatus': Status
            }
          }
        );
      } catch (err) {
        console.error('Update error:', err);
      }
    }
    
    // Clean up after 1 hour
    setTimeout(() => ivrSessions.delete(CallSid), 3600000);
  }
  
  res.json({ success: true });
});

/**
 * POST /api/ivr/fallback
 * Fallback URL if primary flow fails
 */
router.all('/fallback', (req, res) => {
  console.log('⚠️ IVR Fallback triggered:', req.body);
  res.type('application/xml');
  res.send(exotelService.generateErrorResponse());
});

// ═══════════════════════════════════════════════════════════════
// SMS ENDPOINTS
// ═══════════════════════════════════════════════════════════════

/**
 * POST /api/ivr/sms/send
 * Send SMS via Exotel
 */
router.post('/sms/send', async (req, res) => {
  try {
    const { phone, message } = req.body;
    
    if (!phone || !message) {
      return res.status(400).json({
        success: false,
        error: 'phone and message are required'
      });
    }
    
    const result = await exotelService.sendSMS(phone, message);
    res.json(result);
    
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/ivr/sms/bulk
 * Send bulk SMS
 */
router.post('/sms/bulk', async (req, res) => {
  try {
    const { phones, message } = req.body;
    
    if (!phones || !Array.isArray(phones) || !message) {
      return res.status(400).json({
        success: false,
        error: 'phones (array) and message are required'
      });
    }
    
    const result = await exotelService.sendBulkSMS(phones, message);
    res.json(result);
    
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/ivr/sms/status/:sid
 * Get SMS delivery status
 */
router.get('/sms/status/:sid', async (req, res) => {
  try {
    const result = await exotelService.getSMSStatus(req.params.sid);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ═══════════════════════════════════════════════════════════════
// COMPLAINT MANAGEMENT
// ═══════════════════════════════════════════════════════════════

/**
 * GET /api/ivr/complaints
 * Get all IVR complaints
 */
router.get('/complaints', async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    
    const query = { source: 'ivr' };
    if (status) query.status = status;
    
    const complaints = await SMSComplaint.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    
    const total = await SMSComplaint.countDocuments(query);
    
    res.json({
      success: true,
      data: complaints,
      pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) }
    });
    
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/ivr/complaints/:id
 * Get single IVR complaint
 */
router.get('/complaints/:complaintId', async (req, res) => {
  try {
    const complaint = await SMSComplaint.findOne({ 
      complaintId: req.params.complaintId,
      source: 'ivr'
    });
    
    if (!complaint) {
      return res.status(404).json({ success: false, error: 'Not found' });
    }
    
    res.json({ success: true, data: complaint });
    
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PUT /api/ivr/complaints/:id/transcription
 * Update complaint with transcription
 */
router.put('/complaints/:complaintId/transcription', async (req, res) => {
  try {
    const { transcription } = req.body;
    
    const complaint = await SMSComplaint.findOne({ 
      complaintId: req.params.complaintId 
    });
    
    if (!complaint) {
      return res.status(404).json({ success: false, error: 'Not found' });
    }
    
    // Update with transcription
    complaint.rawSmsBody = transcription;
    complaint.location = exotelService.extractLocation(transcription);
    
    if (complaint.metadata) {
      complaint.metadata.needsTranscription = false;
      complaint.metadata.transcriptionText = transcription;
      complaint.metadata.transcribedAt = new Date();
    }
    
    await complaint.save();
    
    res.json({ success: true, data: complaint });
    
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ═══════════════════════════════════════════════════════════════
// STATISTICS & INFO
// ═══════════════════════════════════════════════════════════════

/**
 * GET /api/ivr/stats
 * Get IVR statistics
 */
router.get('/stats', async (req, res) => {
  try {
    const totalCalls = await SMSComplaint.countDocuments({ source: 'ivr' });
    const pendingTranscription = await SMSComplaint.countDocuments({
      source: 'ivr',
      'metadata.needsTranscription': true
    });
    
    // Category breakdown
    const byCategory = await SMSComplaint.aggregate([
      { $match: { source: 'ivr' } },
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);
    
    // Today's calls
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayCalls = await SMSComplaint.countDocuments({
      source: 'ivr',
      createdAt: { $gte: today }
    });
    
    res.json({
      success: true,
      stats: {
        totalCalls,
        todayCalls,
        pendingTranscription,
        activeSessions: ivrSessions.size,
        byCategory: byCategory.reduce((acc, c) => {
          acc[c._id] = c.count;
          return acc;
        }, {})
      }
    });
    
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/ivr/menu
 * Get IVR menu options
 */
router.get('/menu', (req, res) => {
  res.json({
    success: true,
    menu: exotelService.IVR_MENU,
    tollFreeNumber: process.env.EXOTEL_TOLL_FREE || '1800-XXX-XXXX',
    instructions: {
      hi: 'टोल-फ्री नंबर पर कॉल करें, विकल्प चुनें, बीप के बाद बोलें',
      en: 'Call toll-free, select option, speak after beep'
    }
  });
});

/**
 * GET /api/ivr/config
 * Check Exotel configuration status
 */
router.get('/config', (req, res) => {
  res.json({
    success: true,
    configured: exotelService.isConfigured(),
    webhookUrl: process.env.API_URL || 'http://localhost:5000',
    endpoints: {
      welcome: '/api/ivr/welcome',
      handleInput: '/api/ivr/handle-input',
      handleRecording: '/api/ivr/handle-recording',
      statusCallback: '/api/ivr/status-callback',
      fallback: '/api/ivr/fallback'
    }
  });
});

// ═══════════════════════════════════════════════════════════════
// TEST ENDPOINTS
// ═══════════════════════════════════════════════════════════════

/**
 * GET /api/ivr/test/welcome
 * Test welcome XML response
 */
router.get('/test/welcome', (req, res) => {
  res.type('application/xml');
  res.send(exotelService.generateWelcomeResponse());
});

/**
 * POST /api/ivr/test/input
 * Test DTMF input response
 */
router.post('/test/input', (req, res) => {
  const { digit = '1' } = req.body;
  res.type('application/xml');
  res.send(exotelService.generateRecordingPrompt(digit));
});

/**
 * POST /api/ivr/test/confirmation
 * Test confirmation response
 */
router.post('/test/confirmation', (req, res) => {
  const { complaintId = 'CS2512001' } = req.body;
  res.type('application/xml');
  res.send(exotelService.generateConfirmationResponse(complaintId));
});

/**
 * POST /api/ivr/test/call
 * Make test outbound call
 */
router.post('/test/call', async (req, res) => {
  try {
    const { phone } = req.body;
    
    if (!phone) {
      return res.status(400).json({ success: false, error: 'phone required' });
    }
    
    const result = await exotelService.makeCall(phone);
    res.json(result);
    
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
