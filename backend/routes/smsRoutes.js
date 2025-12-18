import express from 'express';
import smsController from '../controllers/smsController.js';

const router = express.Router();

/**
 * SMS Routes - CitySamadhan Basic Phone Support
 * 
 * Webhooks (Public - for SMS providers):
 * - POST /inbound      → Receive incoming SMS
 * - POST /missed-call  → Handle missed calls (IVR trigger)
 * 
 * API (Authenticated):
 * - GET /complaints    → List all SMS complaints
 * - GET /complaints/:id → Get single complaint
 * - GET /track/:phone  → Track by phone number
 * - PUT /complaints/:id/status → Update status
 * - GET /stats         → Statistics
 * - GET /keywords      → Supported keywords
 * 
 * Test (Development):
 * - POST /test/parse   → Test SMS parsing
 * - POST /test/send    → Test SMS sending
 */

// ═══════════════════════════════════════════════════════════════
// PUBLIC WEBHOOKS (No auth - called by SMS providers)
// ═══════════════════════════════════════════════════════════════

/**
 * @route   POST /api/sms/inbound
 * @desc    Webhook for incoming SMS (Fast2SMS, MSG91)
 * @access  Public (webhook)
 * 
 * Query/Body params:
 * - From: sender phone (+919876543210)
 * - Body: SMS text (WATER Sector5)
 */
router.post('/inbound', smsController.handleInboundSMS);

/**
 * @route   POST /api/sms/missed-call
 * @desc    Webhook for missed calls (triggers IVR SMS)
 * @access  Public (webhook)
 * 
 * Query/Body params:
 * - From: caller phone (+919876543210)
 */
router.post('/missed-call', smsController.handleMissedCall);

// Alternative GET endpoints (some providers use GET)
router.get('/inbound', smsController.handleInboundSMS);
router.get('/missed-call', smsController.handleMissedCall);

// ═══════════════════════════════════════════════════════════════
// COMPLAINT MANAGEMENT (Add auth middleware in production)
// ═══════════════════════════════════════════════════════════════

/**
 * @route   GET /api/sms/complaints
 * @desc    Get all SMS complaints (paginated)
 * @access  Private (Admin)
 */
router.get('/complaints', smsController.getAllSMSComplaints);

/**
 * @route   GET /api/sms/complaints/:complaintId
 * @desc    Get single SMS complaint by ID
 * @access  Private (Admin/Worker)
 */
router.get('/complaints/:complaintId', smsController.getSMSComplaintById);

/**
 * @route   GET /api/sms/track/:phone
 * @desc    Track complaints by phone number
 * @access  Public (for citizens to check status)
 */
router.get('/track/:phone', smsController.trackByPhone);

/**
 * @route   PUT /api/sms/complaints/:complaintId/status
 * @desc    Update complaint status (sends SMS notification)
 * @access  Private (Admin/Worker)
 */
router.put('/complaints/:complaintId/status', smsController.updateComplaintStatus);

// ═══════════════════════════════════════════════════════════════
// STATISTICS & INFO
// ═══════════════════════════════════════════════════════════════

/**
 * @route   GET /api/sms/stats
 * @desc    Get SMS complaint statistics
 * @access  Private (Admin)
 */
router.get('/stats', smsController.getSMSStats);

/**
 * @route   GET /api/sms/keywords
 * @desc    Get list of supported SMS keywords
 * @access  Public
 */
router.get('/keywords', smsController.getKeywords);

// ═══════════════════════════════════════════════════════════════
// TEST ENDPOINTS (Development only)
// ═══════════════════════════════════════════════════════════════

/**
 * @route   POST /api/sms/test/parse
 * @desc    Test SMS parsing (development)
 * @access  Public (dev only)
 */
router.post('/test/parse', smsController.testParseSMS);

/**
 * @route   POST /api/sms/test/send
 * @desc    Test SMS sending (development)
 * @access  Public (dev only - disabled in production)
 */
router.post('/test/send', smsController.testSendSMS);

export default router;
