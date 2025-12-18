import mongoose from 'mongoose';

/**
 * SMS Complaint Schema
 * For basic phone (keypad) users - no smartphone required
 * Supports: SMS keywords + Missed Call IVR
 */
const smsComplaintSchema = new mongoose.Schema({
  // Unique complaint ID (CS12345 format)
  complaintId: {
    type: String,
    unique: true,
    required: false  // Auto-generated in pre-save hook
  },
  
  // Phone number (Indian format: +919876543210)
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true,
    index: true
  },
  
  // Original SMS keyword sent by user
  smsKeyword: {
    type: String,
    enum: ['WATER', 'PAANI', 'SAFAI', 'ROAD', 'SADAK', 'LIGHT', 'BIJLI', 'NALI', 'GARBAGE', 'KACHRA', 'OTHER'],
    required: true
  },
  
  // Mapped category
  category: {
    type: String,
    enum: ['WATER_SUPPLY', 'SANITATION', 'ROADS', 'ELECTRICITY', 'DRAINAGE', 'GARBAGE', 'OTHER'],
    required: true
  },
  
  // Department code
  departmentCode: {
    type: String,
    enum: ['WATER', 'SANITATION', 'PWD', 'ELECTRICAL', 'HEALTH', 'OTHER'],
    required: true
  },
  
  // Location extracted from SMS
  location: {
    raw: String,           // Original text: "Sector5", "वार्ड 7"
    area: String,          // Extracted: "Sector 5"
    wardNumber: String,    // Extracted: "5" or "7"
    city: {
      type: String,
      default: 'Bhopal'
    }
  },
  
  // Full SMS body
  rawSmsBody: {
    type: String,
    required: true
  },
  
  // Complaint source
  source: {
    type: String,
    enum: ['sms', 'missed_call', 'ivr'],
    required: true,
    default: 'sms'
  },
  
  // Language preference
  language: {
    type: String,
    enum: ['hi', 'en'],
    default: 'hi'  // Default Hindi for rural users
  },
  
  // Status tracking
  status: {
    type: String,
    enum: ['pending', 'assigned', 'in_progress', 'resolved', 'closed'],
    default: 'pending'
  },
  
  // SMS conversation state (for IVR flow)
  conversationState: {
    type: String,
    enum: ['initial', 'awaiting_category', 'awaiting_location', 'completed'],
    default: 'completed'  // Direct SMS = completed, Missed call = initial
  },
  
  // Priority
  priority: {
    type: String,
    enum: ['P1', 'P2', 'P3', 'P4'],
    default: 'P3'
  },
  
  // Linked to main Complaint (if synced)
  linkedComplaint: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Complaint'
  },
  
  // SMS reply tracking
  smsReplies: [{
    message: String,
    sentAt: { type: Date, default: Date.now },
    status: { type: String, enum: ['sent', 'delivered', 'failed'], default: 'sent' },
    fast2smsId: String
  }],
  
  // Metadata
  metadata: {
    carrier: String,       // Airtel, Jio, etc.
    deviceType: String,    // basic, smartphone
    receivedVia: String    // Fast2SMS, MSG91
  }
}, {
  timestamps: true
});

// Pre-save: Generate unique complaint ID
smsComplaintSchema.pre('save', async function(next) {
  if (!this.complaintId) {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    
    // Count today's SMS complaints
    const count = await mongoose.model('SMSComplaint').countDocuments({
      createdAt: {
        $gte: new Date(date.setHours(0, 0, 0, 0)),
        $lt: new Date(date.setHours(23, 59, 59, 999))
      }
    });
    
    // Format: CS + YY + MM + sequence (CS2512001)
    this.complaintId = `CS${year}${month}${(count + 1).toString().padStart(3, '0')}`;
  }
  next();
});

// Index for faster queries
smsComplaintSchema.index({ phone: 1, createdAt: -1 });
smsComplaintSchema.index({ complaintId: 1 });
smsComplaintSchema.index({ status: 1 });
smsComplaintSchema.index({ conversationState: 1 });

const SMSComplaint = mongoose.model('SMSComplaint', smsComplaintSchema);

export default SMSComplaint;
