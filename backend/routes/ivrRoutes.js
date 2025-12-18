import express from 'express';
import ivrService from '../services/ivrService.js';
import SMSComplaint from '../models/SMSComplaint.js';

const router = express.Router();

/**
 * IVR Routes - Multi-Language Toll-Free Call Handling
 * 
 * FLOW:
 * 1. /welcome → Welcome + Language Menu (1-7)
 * 2. /language-selected → Confirm language + Record prompt
 * 3. /confirm-record → User presses 1 to record
 * 4. /handle-recording → Voice recording received
 * 5. /process-recording → Speech-to-Text + Classification + Create Complaint
 */

// Store active IVR sessions (in production, use Redis)
const ivrSessions = new Map();

// ═══════════════════════════════════════════════════════════════
// EXOTEL WEBHOOK ENDPOINTS
// ═══════════════════════════════════════════════════════════════

/**
 * POST /api/ivr/welcome
 * Called when user first connects to toll-free number
 * Returns: Welcome message + Language selection menu
 */
router.post('/welcome', (req, res) => {
  console.log('📞 Incoming IVR Call:', req.body);
  
  const { CallSid, From, To } = req.body;
  
  // Store session
  ivrSessions.set(CallSid, {
    callSid: CallSid,
    callerNumber: From,
    tollfreeNumber: To,
    startTime: new Date(),
    status: 'language_selection',
    language: null
  });
  
  // Return welcome + language menu text for Exotel
  res.json({
    prompt: ivrService.getWelcomeResponse(),
    action: 'gather',
    numDigits: 1,
    nextUrl: '/api/ivr/language-selected'
  });
});

// GET version for testing
router.get('/welcome', (req, res) => {
  res.json({
    prompt: ivrService.getWelcomeResponse(),
    info: 'Welcome endpoint - returns language selection menu'
  });
});

/**
 * POST /api/ivr/language-selected
 * Called when user presses 1-7 for language selection
 */
router.post('/language-selected', (req, res) => {
  console.log('🌐 Language Selected:', req.body);
  
  const { CallSid, Digits, digits, From } = req.body;
  const digit = Digits || digits || '1';
  const callSid = CallSid || req.body.callSid;
  
  // Handle language selection
  const result = ivrService.handleLanguageSelection(digit);
  
  if (!result.success) {
    // Invalid language - redirect back to menu
    return res.json({
      prompt: result.prompt,
      action: 'redirect',
      redirectUrl: '/api/ivr/welcome'
    });
  }
  
  // Update session with selected language
  const session = ivrSessions.get(callSid) || { callerNumber: From };
  session.language = result.languageCode;
  session.languageName = result.languageName;
  session.status = 'language_confirmed';
  ivrSessions.set(callSid, session);
  
  // Return confirmation + prompt to record
  res.json({
    prompt: result.prompt,
    voice: result.voice,
    action: 'gather',
    numDigits: 1,
    nextUrl: '/api/ivr/confirm-record',
    languageCode: result.languageCode
  });
});

/**
 * POST /api/ivr/confirm-record
 * Called when user presses 1 to start recording
 */
router.post('/confirm-record', (req, res) => {
  console.log('🎙️ Confirm Record:', req.body);
  
  const { CallSid, Digits, digits, From } = req.body;
  const digit = Digits || digits || '1';
  const callSid = CallSid || req.body.callSid;
  
  // Get session
  const session = ivrSessions.get(callSid) || { language: 'hi', callerNumber: From };
  const languageCode = session.language || 'hi';
  
  // Validate input
  const result = ivrService.handleRecordConfirm(digit, languageCode);
  
  if (!result.success) {
    return res.json({
      prompt: result.prompt,
      action: 'redirect',
      redirectUrl: '/api/ivr/language-selected'
    });
  }
  
  // Update session
  session.status = 'recording';
  ivrSessions.set(callSid, session);
  
  // Return recording prompt
  res.json({
    prompt: ivrService.getRecordingPrompt(languageCode),
    action: 'record',
    maxLength: 120,
    finishOnKey: '#',
    playBeep: true,
    nextUrl: '/api/ivr/handle-recording'
  });
});

/**
 * POST /api/ivr/handle-recording
 * Called when user finishes recording their complaint
 */
router.post('/handle-recording', async (req, res) => {
  console.log('🎙️ Recording Complete:', req.body);
  
  const { CallSid, RecordingUrl, From, RecordingDuration } = req.body;
  const callSid = CallSid || req.body.callSid;
  
  // Get session
  const session = ivrSessions.get(callSid) || { language: 'hi', callerNumber: From };
  session.recordingUrl = RecordingUrl;
  session.recordingDuration = RecordingDuration;
  session.status = 'processing';
  ivrSessions.set(callSid, session);
  
  const languageCode = session.language || 'hi';
  const callerNumber = session.callerNumber || From;
  
  // Process the recording (Speech-to-Text + Classification + Create Complaint)
  const result = await ivrService.processVoiceComplaint(
    RecordingUrl,
    callerNumber,
    languageCode,
    callSid
  );
  
  if (result.success) {
    // Update session
    session.complaintId = result.complaintId;
    session.status = 'completed';
    ivrSessions.set(callSid, session);
    
    // Return confirmation message
    res.json({
      prompt: result.confirmationMessage,
      action: 'hangup',
      complaintId: result.complaintId,
      transcription: result.transcription,
      classification: result.classification
    });
  } else {
    // Return error message
    res.json({
      prompt: result.errorMessage,
      action: 'hangup',
      error: result.error
    });
  }
});
    // Trigger async transcription
    transcribeInBackground(CallSid, RecordingUrl, session);
  }
  
  // For now, create complaint with recording URL (transcription will update later)
  try {
    const menuOption = ivrService.IVR_MENU[session.selectedCategory || '0'];
    
    const complaint = new SMSComplaint({
      phone: normalizePhone(From || session.callerNumber),
      smsKeyword: menuOption?.category?.split('_')[0] || 'OTHER',
      category: menuOption?.category || 'OTHER',
      departmentCode: menuOption?.department || 'OTHER',
      rawSmsBody: `[Voice Recording] ${RecordingUrl}`,
      source: 'ivr',
      language: 'hi',
      conversationState: 'completed',
      metadata: {
        callSid: CallSid,
        recordingUrl: RecordingUrl,
        recordingDuration: RecordingDuration,
        transcriptionPending: true
      }
    });
    
    await complaint.save();
    session.complaintId = complaint.complaintId;
    ivrSessions.set(CallSid, session);
    
    // Return confirmation
    res.type('application/xml');
    res.send(ivrService.VOICE_PROMPTS.confirmation(complaint.complaintId));
    
  } catch (error) {
    console.error('❌ IVR Complaint Creation Error:', error);
    res.type('application/xml');
    res.send(ivrService.VOICE_PROMPTS.error);
  }
});

/**
 * POST /api/ivr/transcription
 * Callback when transcription is ready (from Exotel or our async process)
 */
router.post('/transcription', async (req, res) => {
  console.log('📝 Transcription Received:', req.body);
  
  const { CallSid, TranscriptionText, RecordingUrl } = req.body;
  
  // Get session
  const session = ivrSessions.get(CallSid);
  
  if (session && session.complaintId) {
    // Update complaint with transcription
    try {
      const complaint = await SMSComplaint.findOne({ complaintId: session.complaintId });
      
      if (complaint) {
        complaint.rawSmsBody = TranscriptionText || complaint.rawSmsBody;
        complaint.location = ivrService.extractLocationFromText?.(TranscriptionText) || complaint.location;
        
        if (complaint.metadata) {
          complaint.metadata.transcriptionPending = false;
          complaint.metadata.transcriptionText = TranscriptionText;
        }
        
        await complaint.save();
        console.log(`✅ Complaint ${session.complaintId} updated with transcription`);
      }
    } catch (error) {
      console.error('Transcription update error:', error);
    }
  }
  
  res.json({ success: true, message: 'Transcription processed' });
});

/**
 * POST /api/ivr/status
 * Call status callback (answered, completed, failed)
 */
router.post('/status', (req, res) => {
  console.log('📊 Call Status:', req.body);
  
  const { CallSid, Status, Duration } = req.body;
  
  const session = ivrSessions.get(CallSid);
  if (session) {
    session.callStatus = Status;
    session.callDuration = Duration;
    session.endTime = new Date();
    ivrSessions.set(CallSid, session);
    
    // Clean up old sessions after 1 hour
    setTimeout(() => ivrSessions.delete(CallSid), 3600000);
  }
  
  res.json({ success: true });
});

// ═══════════════════════════════════════════════════════════════
// API ENDPOINTS
// ═══════════════════════════════════════════════════════════════

/**
 * GET /api/ivr/stats
 * Get IVR call statistics
 */
router.get('/stats', async (req, res) => {
  try {
    const totalIVRComplaints = await SMSComplaint.countDocuments({ source: 'ivr' });
    const pendingTranscriptions = await SMSComplaint.countDocuments({ 
      source: 'ivr',
      'metadata.transcriptionPending': true 
    });
    
    // Active sessions
    const activeSessions = Array.from(ivrSessions.values())
      .filter(s => !s.endTime)
      .length;
    
    res.json({
      success: true,
      stats: {
        totalIVRComplaints,
        pendingTranscriptions,
        activeSessions,
        sessionsInMemory: ivrSessions.size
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
    menu: ivrService.IVR_MENU,
    instructions: {
      hi: 'टोल-फ्री नंबर पर कॉल करें, विकल्प चुनें, और अपनी समस्या बोलें',
      en: 'Call toll-free number, select option, and speak your complaint'
    }
  });
});

/**
 * POST /api/ivr/test/welcome
 * Test welcome message generation
 */
router.post('/test/welcome', (req, res) => {
  res.type('application/xml');
  res.send(ivrService.getWelcomeResponse());
});

/**
 * POST /api/ivr/test/input
 * Test DTMF input handling
 */
router.post('/test/input', (req, res) => {
  const { digit } = req.body;
  res.type('application/xml');
  res.send(ivrService.handleDTMFInput(digit || '1'));
});

// ═══════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Background transcription (when provider doesn't support auto-transcribe)
 */
async function transcribeInBackground(callSid, recordingUrl, session) {
  try {
    console.log(`🔄 Starting background transcription for ${callSid}`);
    
    const result = await ivrService.transcribeAudio(recordingUrl);
    
    if (result.success && result.text) {
      // Update complaint
      const complaint = await SMSComplaint.findOne({ complaintId: session.complaintId });
      
      if (complaint) {
        complaint.rawSmsBody = result.text;
        complaint.location = extractLocation(result.text);
        
        if (complaint.metadata) {
          complaint.metadata.transcriptionPending = false;
          complaint.metadata.transcriptionText = result.text;
        }
        
        await complaint.save();
        console.log(`✅ Background transcription complete for ${session.complaintId}`);
      }
    }
  } catch (error) {
    console.error('Background transcription error:', error);
  }
}

/**
 * Extract location from text
 */
function extractLocation(text) {
  if (!text) return { raw: 'Not specified' };
  
  const result = { raw: text, area: null, wardNumber: null };
  
  const wardMatch = text.match(/(?:ward|वार्ड)\s*(?:no\.?)?\s*(\d+)/i);
  if (wardMatch) {
    result.wardNumber = wardMatch[1];
    result.area = `Ward ${wardMatch[1]}`;
  }
  
  const sectorMatch = text.match(/(?:sector|सेक्टर)\s*(\d+)/i);
  if (sectorMatch) {
    result.wardNumber = sectorMatch[1];
    result.area = `Sector ${sectorMatch[1]}`;
  }
  
  return result;
}

/**
 * Normalize phone number
 */
function normalizePhone(phone) {
  if (!phone) return '+910000000000';
  let cleaned = phone.toString().replace(/\D/g, '');
  if (cleaned.length === 10) return '+91' + cleaned;
  if (cleaned.startsWith('91') && cleaned.length === 12) return '+' + cleaned;
  return '+91' + cleaned.slice(-10);
}

export default router;
