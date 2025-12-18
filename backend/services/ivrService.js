import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

/**
 * IVR Service - Multi-Language Toll-Free Call Handling
 * Provider: Exotel
 * 
 * Flow:
 * 1. User calls toll-free number
 * 2. Welcome greeting plays
 * 3. Language selection menu (7 languages)
 * 4. Language confirmed, prompt to record
 * 5. User records voice complaint
 * 6. Voice converted to text via Speech-to-Text API
 * 7. Text classified using ML to detect category
 * 8. Complaint created in database
 * 9. Confirmation with complaint ID played
 */

// ═══════════════════════════════════════════════════════════════
// IVR CONFIGURATION
// ═══════════════════════════════════════════════════════════════

const IVR_CONFIG = {
  // Exotel credentials
  exotel: {
    sid: process.env.EXOTEL_SID,
    apiKey: process.env.EXOTEL_API_KEY,
    apiToken: process.env.EXOTEL_API_TOKEN,
    subdomain: process.env.EXOTEL_SUBDOMAIN || 'api.exotel.com',
    callerId: process.env.EXOTEL_CALLER_ID
  }
};

// ═══════════════════════════════════════════════════════════════
// 7 LANGUAGE SUPPORT (Same as App/Website)
// ═══════════════════════════════════════════════════════════════

const LANGUAGES = {
  '1': { 
    code: 'hi', 
    name: 'Hindi',
    nativeName: 'हिंदी',
    voice: 'hi-IN',
    confirmMessage: 'आपने हिंदी भाषा चुनी है।',
    recordPrompt: 'कृपया बीप के बाद अपनी समस्या बताएं। बोलने के बाद हैश दबाएं।',
    confirmationMessage: (id) => `आपकी शिकायत दर्ज हो गई है। शिकायत नंबर ${id}। SMS द्वारा पुष्टि भेजी जाएगी। धन्यवाद।`,
    errorMessage: 'क्षमा करें, कुछ गलत हो गया। कृपया दोबारा कॉल करें।'
  },
  '2': { 
    code: 'en', 
    name: 'English',
    nativeName: 'English',
    voice: 'en-IN',
    confirmMessage: 'You have selected English.',
    recordPrompt: 'Please describe your problem after the beep. Press hash when done.',
    confirmationMessage: (id) => `Your complaint has been registered. Complaint number ${id}. Confirmation will be sent via SMS. Thank you.`,
    errorMessage: 'Sorry, something went wrong. Please call again.'
  },
  '3': { 
    code: 'mr', 
    name: 'Marathi',
    nativeName: 'मराठी',
    voice: 'mr-IN',
    confirmMessage: 'आपण मराठी भाषा निवडली आहे.',
    recordPrompt: 'कृपया बीप नंतर तुमची समस्या सांगा. बोलल्यानंतर हॅश दाबा.',
    confirmationMessage: (id) => `तुमची तक्रार नोंदवली गेली आहे. तक्रार क्रमांक ${id}. SMS द्वारे पुष्टी पाठवली जाईल. धन्यवाद.`,
    errorMessage: 'क्षमस्व, काहीतरी चूक झाली. कृपया पुन्हा कॉल करा.'
  },
  '4': { 
    code: 'gu', 
    name: 'Gujarati',
    nativeName: 'ગુજરાતી',
    voice: 'gu-IN',
    confirmMessage: 'તમે ગુજરાતી ભાષા પસંદ કરી છે.',
    recordPrompt: 'કૃપા કરીને બીપ પછી તમારી સમસ્યા જણાવો. બોલ્યા પછી હેશ દબાવો.',
    confirmationMessage: (id) => `તમારી ફરિયાદ નોંધાઈ ગઈ છે. ફરિયાદ નંબર ${id}. SMS દ્વારા પુષ્ટિ મોકલવામાં આવશે. આભાર.`,
    errorMessage: 'માફ કરશો, કંઈક ખોટું થયું. કૃપા કરીને ફરી કૉલ કરો.'
  },
  '5': { 
    code: 'bn', 
    name: 'Bengali',
    nativeName: 'বাংলা',
    voice: 'bn-IN',
    confirmMessage: 'আপনি বাংলা ভাষা নির্বাচন করেছেন।',
    recordPrompt: 'দয়া করে বীপের পরে আপনার সমস্যা বলুন। বলার পরে হ্যাশ চাপুন।',
    confirmationMessage: (id) => `আপনার অভিযোগ নথিভুক্ত করা হয়েছে। অভিযোগ নম্বর ${id}। SMS এর মাধ্যমে নিশ্চিতকরণ পাঠানো হবে। ধন্যবাদ।`,
    errorMessage: 'দুঃখিত, কিছু ভুল হয়েছে। দয়া করে আবার কল করুন।'
  },
  '6': { 
    code: 'ta', 
    name: 'Tamil',
    nativeName: 'தமிழ்',
    voice: 'ta-IN',
    confirmMessage: 'நீங்கள் தமிழ் மொழியை தேர்வு செய்துள்ளீர்கள்.',
    recordPrompt: 'பீப் ஒலிக்குப் பிறகு உங்கள் பிரச்சனையை சொல்லுங்கள். முடிந்ததும் ஹாஷ் அழுத்துங்கள்.',
    confirmationMessage: (id) => `உங்கள் புகார் பதிவு செய்யப்பட்டது. புகார் எண் ${id}. SMS மூலம் உறுதிப்படுத்தல் அனுப்பப்படும். நன்றி.`,
    errorMessage: 'மன்னிக்கவும், ஏதோ தவறு நடந்தது. மீண்டும் அழைக்கவும்.'
  },
  '7': { 
    code: 'te', 
    name: 'Telugu',
    nativeName: 'తెలుగు',
    voice: 'te-IN',
    confirmMessage: 'మీరు తెలుగు భాషను ఎంచుకున్నారు.',
    recordPrompt: 'దయచేసి బీప్ తర్వాత మీ సమస్యను చెప్పండి. చెప్పిన తర్వాత హాష్ నొక్కండి.',
    confirmationMessage: (id) => `మీ ఫిర్యాదు నమోదు చేయబడింది. ఫిర్యాదు నంబర్ ${id}. SMS ద్వారా నిర్ధారణ పంపబడుతుంది. ధన్యవాదాలు.`,
    errorMessage: 'క్షమించండి, ఏదో తప్పు జరిగింది. దయచేసి మళ్ళీ కాల్ చేయండి.'
  }
};

// Category classification keywords for each language
const CATEGORY_KEYWORDS = {
  WATER_SUPPLY: {
    hi: ['पानी', 'नल', 'टंकी', 'water', 'पाइप', 'बोरवेल', 'हैंडपंप', 'कुआं', 'जल'],
    en: ['water', 'tap', 'pipe', 'tank', 'borewell', 'handpump', 'well', 'supply'],
    mr: ['पाणी', 'नल', 'पाइप', 'टाकी', 'बोअरवेल', 'हातपंप'],
    gu: ['પાણી', 'નળ', 'પાઇપ', 'ટાંકી', 'બોરવેલ', 'હેન્ડપંપ'],
    bn: ['জল', 'পানি', 'কল', 'পাইপ', 'ট্যাঙ্ক', 'বোরওয়েল', 'হ্যান্ডপাম্প'],
    ta: ['தண்ணீர்', 'குழாய்', 'பைப்', 'டேங்க்', 'போர்வெல்', 'கைபம்ப்'],
    te: ['నీరు', 'కొళాయి', 'పైపు', 'ట్యాంక్', 'బోర్వెల్', 'హ్యాండ్‌పంప్']
  },
  ELECTRICITY: {
    hi: ['बिजली', 'लाइट', 'करंट', 'मीटर', 'तार', 'पोल', 'ट्रांसफार्मर', 'बिल'],
    en: ['electricity', 'light', 'current', 'meter', 'wire', 'pole', 'transformer', 'bill', 'power'],
    mr: ['वीज', 'लाइट', 'करंट', 'मीटर', 'तार', 'पोल', 'ट्रान्सफॉर्मर'],
    gu: ['વીજળી', 'લાઇટ', 'કરંટ', 'મીટર', 'તાર', 'પોલ', 'ટ્રાન્સફોર્મર'],
    bn: ['বিদ্যুৎ', 'লাইট', 'কারেন্ট', 'মিটার', 'তার', 'পোল', 'ট্রান্সফর্মার'],
    ta: ['மின்சாரம்', 'லைட்', 'கரண்ட்', 'மீட்டர்', 'வயர்', 'போல்', 'டிரான்ஸ்பார்மர்'],
    te: ['కరెంట్', 'లైట్', 'విద్యుత్', 'మీటర్', 'వైర్', 'పోల్', 'ట్రాన్స్‌ఫార్మర్']
  },
  ROADS: {
    hi: ['सड़क', 'रोड', 'गड्ढा', 'रास्ता', 'पुल', 'नाली', 'फुटपाथ'],
    en: ['road', 'pothole', 'path', 'bridge', 'drain', 'footpath', 'highway', 'street'],
    mr: ['रस्ता', 'रोड', 'खड्डा', 'पूल', 'नाली', 'फुटपाथ'],
    gu: ['રસ્તો', 'રોડ', 'ખાડો', 'પુલ', 'નાળી', 'ફૂટપાથ'],
    bn: ['রাস্তা', 'রোড', 'গর্ত', 'সেতু', 'নালা', 'ফুটপাথ'],
    ta: ['சாலை', 'ரோடு', 'குழி', 'பாலம்', 'வடிகால்', 'நடைபாதை'],
    te: ['రోడ్డు', 'రహదారి', 'గుంత', 'వంతెన', 'కాలువ', 'ఫుట్‌పాత్']
  },
  SANITATION: {
    hi: ['सफाई', 'गंदगी', 'कूड़ा', 'नाला', 'सीवर', 'शौचालय', 'टॉयलेट'],
    en: ['sanitation', 'cleaning', 'garbage', 'sewer', 'toilet', 'drain', 'dirty'],
    mr: ['स्वच्छता', 'सफाई', 'कचरा', 'गटार', 'शौचालय'],
    gu: ['સફાઈ', 'ગંદકી', 'કચરો', 'ગટર', 'શૌચાલય'],
    bn: ['পরিষ্কার', 'সাফাই', 'ময়লা', 'নর্দমা', 'শৌচাগার'],
    ta: ['தூய்மை', 'சுத்தம்', 'குப்பை', 'சாக்கடை', 'கழிவறை'],
    te: ['పరిశుభ్రత', 'శుభ్రత', 'చెత్త', 'మురుగు', 'మరుగుదొడ్డి']
  },
  GARBAGE: {
    hi: ['कचरा', 'कूड़ा', 'गार्बेज', 'डस्टबिन', 'कचरा गाड़ी'],
    en: ['garbage', 'trash', 'waste', 'dustbin', 'garbage truck', 'litter'],
    mr: ['कचरा', 'डस्टबिन', 'कचरा गाडी'],
    gu: ['કચરો', 'ડસ્ટબિન', 'કચરાની ગાડી'],
    bn: ['আবর্জনা', 'ময়লা', 'ডাস্টবিন', 'ময়লার গাড়ি'],
    ta: ['குப்பை', 'தூசிப்பெட்டி', 'குப்பை வண்டி'],
    te: ['చెత్త', 'డస్ట్‌బిన్', 'చెత్త బండి']
  },
  STREETLIGHT: {
    hi: ['स्ट्रीट लाइट', 'सड़क बत्ती', 'खंभा', 'रात'],
    en: ['streetlight', 'street light', 'lamp', 'night light', 'pole light'],
    mr: ['रस्त्यावरील दिवा', 'पथदिवा'],
    gu: ['સ્ટ્રીટ લાઇટ', 'રસ્તાની લાઇટ'],
    bn: ['রাস্তার বাতি', 'স্ট্রিট লাইট'],
    ta: ['தெரு விளக்கு', 'ஸ்ட்ரீட் லைட்'],
    te: ['వీధి దీపం', 'స్ట్రీట్ లైట్']
  },
  OTHER: {
    hi: ['अन्य', 'दूसरा', 'और'],
    en: ['other', 'misc', 'general'],
    mr: ['इतर'],
    gu: ['અન્ય'],
    bn: ['অন্যান্য'],
    ta: ['மற்றவை'],
    te: ['ఇతర']
  }
};

// Department mapping
const CATEGORY_TO_DEPARTMENT = {
  'WATER_SUPPLY': 'WATER',
  'ELECTRICITY': 'ELECTRICAL',
  'ROADS': 'PWD',
  'SANITATION': 'SANITATION',
  'GARBAGE': 'HEALTH',
  'STREETLIGHT': 'ELECTRICAL',
  'OTHER': 'OTHER'
};

// ═══════════════════════════════════════════════════════════════
// VOICE PROMPTS - Exotel XML Format
// ═══════════════════════════════════════════════════════════════

const VOICE_PROMPTS = {
  // Welcome message - multi-language
  welcome: `सिटी समाधान में आपका स्वागत है। Welcome to City Samadhaan.`,
  
  // Language selection menu
  languageMenu: `अपनी भाषा चुनें। Choose your language. 
हिंदी के लिए 1 दबाएं। For English press 2. 
मराठी साठी 3 दाबा। ગુજરાતી માટે 4 દબાવો। 
বাংলার জন্য 5 টিপুন। தமிழுக்கு 6 அழுத்தவும்। 
తెలుగు కోసం 7 నొక్కండి।`,

  // Prompts for recording (by language)
  recordingPrompt: {
    hi: 'शिकायत दर्ज करने के लिए 1 दबाएं।',
    en: 'Press 1 to register your complaint.',
    mr: 'तक्रार नोंदवण्यासाठी 1 दाबा।',
    gu: 'ફરિયાદ નોંધાવવા માટે 1 દબાવો।',
    bn: 'অভিযোগ দায়ের করতে 1 টিপুন।',
    ta: 'புகார் பதிவு செய்ய 1 அழுத்தவும்।',
    te: 'ఫిర్యాదు నమోదు చేయడానికి 1 నొక్కండి।'
  },

  // Error messages
  invalidLanguage: 'गलत विकल्प। कृपया 1 से 7 के बीच कोई नंबर दबाएं। Invalid option. Please press a number between 1 and 7.',
  
  error: {
    hi: 'क्षमा करें, कुछ गलत हो गया। कृपया दोबारा कॉल करें।',
    en: 'Sorry, something went wrong. Please call again.',
    default: 'क्षमा करें। Sorry, please call again.'
  }
};

// ═══════════════════════════════════════════════════════════════
// EXOTEL IVR HANDLERS - MULTI-LANGUAGE FLOW
// ═══════════════════════════════════════════════════════════════

/**
 * Generate welcome IVR response
 * Called when user first connects
 */
export function getWelcomeResponse() {
  return `${VOICE_PROMPTS.welcome} ${VOICE_PROMPTS.languageMenu}`;
}

/**
 * Get language menu prompt
 */
export function getLanguageMenuResponse() {
  return VOICE_PROMPTS.languageMenu;
}

/**
 * Handle language selection (digit 1-7)
 * @param {string} digit - Pressed digit (1-7)
 */
export function handleLanguageSelection(digit) {
  const language = LANGUAGES[digit];
  
  if (!language) {
    return {
      success: false,
      prompt: VOICE_PROMPTS.invalidLanguage,
      redirect: true
    };
  }
  
  return {
    success: true,
    languageCode: language.code,
    languageName: language.name,
    prompt: `${language.confirmMessage} ${language.recordPrompt}`,
    voice: language.voice
  };
}

/**
 * Handle confirm to record (digit 1)
 * @param {string} digit - Pressed digit
 * @param {string} languageCode - Selected language code
 */
export function handleRecordConfirm(digit, languageCode = 'hi') {
  const language = Object.values(LANGUAGES).find(l => l.code === languageCode) || LANGUAGES['1'];
  
  if (digit !== '1') {
    return {
      success: false,
      prompt: language.errorMessage,
      redirect: true
    };
  }
  
  return {
    success: true,
    prompt: language.recordPrompt
  };
}

/**
 * Get recording prompt in selected language
 * @param {string} languageCode - Language code (hi, en, mr, etc.)
 */
export function getRecordingPrompt(languageCode = 'hi') {
  const language = Object.values(LANGUAGES).find(l => l.code === languageCode) || LANGUAGES['1'];
  return language.recordPrompt;
}

/**
 * Get confirmation message in selected language
 * @param {string} complaintId - Generated complaint ID
 * @param {string} languageCode - Language code
 */
export function getConfirmationMessage(complaintId, languageCode = 'hi') {
  const language = Object.values(LANGUAGES).find(l => l.code === languageCode) || LANGUAGES['1'];
  return language.confirmationMessage(complaintId);
}

/**
 * Get error message in selected language
 * @param {string} languageCode - Language code
 */
export function getErrorMessage(languageCode = 'hi') {
  const language = Object.values(LANGUAGES).find(l => l.code === languageCode) || LANGUAGES['1'];
  return language.errorMessage;
}

/**
 * Handle voice recording completion
 * @param {string} recordingUrl - URL of recorded audio
 * @param {string} callSid - Unique call ID
 * @param {string} callerNumber - Caller's phone number
 * @param {string} languageCode - Selected language code
 */
export async function handleRecording(recordingUrl, callSid, callerNumber, languageCode = 'hi') {
  try {
    // Store recording info for later transcription
    const ivrSession = {
      callSid,
      callerNumber,
      recordingUrl,
      languageCode,
      status: 'recording_received',
      createdAt: new Date()
    };
    
    console.log('📞 IVR Recording received:', ivrSession);
    
    return {
      success: true,
      session: ivrSession
    };
    
  } catch (error) {
    console.error('❌ IVR Recording Error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Classify complaint text using keywords
 * @param {string} text - Transcribed text
 * @param {string} languageCode - Language code
 */
export function classifyComplaintText(text, languageCode = 'hi') {
  const textLower = text.toLowerCase();
  
  // Check each category's keywords
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    const langKeywords = keywords[languageCode] || keywords['en'] || [];
    
    for (const keyword of langKeywords) {
      if (textLower.includes(keyword.toLowerCase())) {
        return {
          category,
          department: CATEGORY_TO_DEPARTMENT[category],
          keyword,
          confidence: 0.8
        };
      }
    }
  }
  
  // Default to OTHER
  return {
    category: 'OTHER',
    department: 'OTHER',
    keyword: null,
    confidence: 0.3
  };
}

/**
 * Process voice recording - Full pipeline
 * Speech-to-Text → Classification → Create Complaint
 * @param {string} recordingUrl - Recording URL
 * @param {string} callerNumber - Phone number
 * @param {string} languageCode - Selected language
 * @param {string} callSid - Call session ID
 */
export async function processVoiceComplaint(recordingUrl, callerNumber, languageCode = 'hi', callSid) {
  try {
    // Step 1: Transcribe audio to text
    console.log('🎙️ Transcribing audio...');
    const transcriptionResult = await transcribeAudioWithLanguage(recordingUrl, languageCode);
    
    if (!transcriptionResult.success || !transcriptionResult.text) {
      throw new Error('Transcription failed: ' + (transcriptionResult.error || 'Empty text'));
    }
    
    const transcribedText = transcriptionResult.text;
    console.log('📝 Transcribed:', transcribedText);
    
    // Step 2: Classify text to detect category
    const classification = classifyComplaintText(transcribedText, languageCode);
    console.log('🏷️ Classification:', classification);
    
    // Step 3: Extract location
    const location = extractLocationFromText(transcribedText);
    
    // Step 4: Create complaint in database
    const SMSComplaint = (await import('../models/SMSComplaint.js')).default;
    
    const complaint = new SMSComplaint({
      phone: normalizePhone(callerNumber),
      smsKeyword: classification.category.split('_')[0],
      category: classification.category,
      departmentCode: classification.department,
      location: location,
      rawSmsBody: transcribedText,
      source: 'ivr',
      language: languageCode,
      conversationState: 'completed',
      metadata: {
        callSid: callSid,
        recordingUrl: recordingUrl,
        classificationConfidence: classification.confidence,
        source: 'toll_free_ivr_multilang'
      }
    });
    
    await complaint.save();
    console.log(`✅ IVR Complaint Created: ${complaint.complaintId}`);
    
    // Step 5: Send confirmation SMS in selected language
    await sendConfirmationSMS(callerNumber, complaint.complaintId, classification.category, languageCode);
    
    return {
      success: true,
      complaintId: complaint.complaintId,
      transcription: transcribedText,
      classification,
      confirmationMessage: getConfirmationMessage(complaint.complaintId, languageCode)
    };
    
  } catch (error) {
    console.error('❌ Voice complaint processing error:', error);
    return {
      success: false,
      error: error.message,
      errorMessage: getErrorMessage(languageCode)
    };
  }
}

/**
 * Send confirmation SMS in selected language
 */
async function sendConfirmationSMS(phone, complaintId, category, languageCode) {
  try {
    const fast2smsService = (await import('./fast2smsService.js')).default;
    
    const messages = {
      hi: `✅ शिकायत दर्ज!\n\nID: ${complaintId}\nश्रेणी: ${getCategoryName(category, 'hi')}\n\nट्रैक करें: citysamadhan.gov.in/track/${complaintId}\n\n- सिटी समाधान`,
      en: `✅ Complaint Registered!\n\nID: ${complaintId}\nCategory: ${getCategoryName(category, 'en')}\n\nTrack: citysamadhan.gov.in/track/${complaintId}\n\n- CitySamadhan`,
      mr: `✅ तक्रार नोंदवली!\n\nID: ${complaintId}\nप्रकार: ${getCategoryName(category, 'mr')}\n\nट्रॅक करा: citysamadhan.gov.in/track/${complaintId}\n\n- सिटी समाधान`,
      gu: `✅ ફરિયાદ નોંધાઈ!\n\nID: ${complaintId}\nપ્રકાર: ${getCategoryName(category, 'gu')}\n\nટ્રૅક કરો: citysamadhan.gov.in/track/${complaintId}\n\n- સિટી સમાધાન`,
      bn: `✅ অভিযোগ নথিভুক্ত!\n\nID: ${complaintId}\nবিভাগ: ${getCategoryName(category, 'bn')}\n\nট্র্যাক করুন: citysamadhan.gov.in/track/${complaintId}\n\n- সিটি সমাধান`,
      ta: `✅ புகார் பதிவு!\n\nID: ${complaintId}\nவகை: ${getCategoryName(category, 'ta')}\n\nடிராக்: citysamadhan.gov.in/track/${complaintId}\n\n- சிட்டி சமாதான்`,
      te: `✅ ఫిర్యాదు నమోదు!\n\nID: ${complaintId}\nవర్గం: ${getCategoryName(category, 'te')}\n\nట్రాక్: citysamadhan.gov.in/track/${complaintId}\n\n- సిటీ సమాధాన్`
    };
    
    const message = messages[languageCode] || messages['en'];
    await fast2smsService.sendSMS(phone, message);
    
  } catch (error) {
    console.error('SMS send error:', error.message);
  }
}

/**
 * Get category name in language
 */
function getCategoryName(category, languageCode) {
  const categoryNames = {
    WATER_SUPPLY: { hi: 'पानी', en: 'Water', mr: 'पाणी', gu: 'પાણી', bn: 'জল', ta: 'தண்ணீர்', te: 'నీరు' },
    ELECTRICITY: { hi: 'बिजली', en: 'Electricity', mr: 'वीज', gu: 'વીજળી', bn: 'বিদ্যুৎ', ta: 'மின்சாரம்', te: 'విద్యుత్' },
    ROADS: { hi: 'सड़क', en: 'Roads', mr: 'रस्ता', gu: 'રસ્તો', bn: 'রাস্তা', ta: 'சாலை', te: 'రోడ్డు' },
    SANITATION: { hi: 'सफाई', en: 'Sanitation', mr: 'स्वच्छता', gu: 'સફાઈ', bn: 'পরিষ্কার', ta: 'தூய்மை', te: 'పరిశుభ్రత' },
    GARBAGE: { hi: 'कचरा', en: 'Garbage', mr: 'कचरा', gu: 'કચરો', bn: 'আবর্জনা', ta: 'குப்பை', te: 'చెత్త' },
    STREETLIGHT: { hi: 'स्ट्रीट लाइट', en: 'Street Light', mr: 'पथदिवा', gu: 'સ્ટ્રીટ લાઇટ', bn: 'রাস্তার বাতি', ta: 'தெரு விளக்கு', te: 'వీధి దీపం' },
    OTHER: { hi: 'अन्य', en: 'Other', mr: 'इतर', gu: 'અન્ય', bn: 'অন্যান্য', ta: 'மற்றவை', te: 'ఇతర' }
  };
  
  return categoryNames[category]?.[languageCode] || categoryNames[category]?.['en'] || category;
}

// ═══════════════════════════════════════════════════════════════
// SPEECH-TO-TEXT (Multi-Language Support)
// ═══════════════════════════════════════════════════════════════

/**
 * Language code mapping for speech APIs
 */
const SPEECH_LANGUAGE_CODES = {
  hi: { google: 'hi-IN', azure: 'hi-IN', assemblyai: 'hi' },
  en: { google: 'en-IN', azure: 'en-IN', assemblyai: 'en' },
  mr: { google: 'mr-IN', azure: 'mr-IN', assemblyai: 'hi' }, // Marathi
  gu: { google: 'gu-IN', azure: 'gu-IN', assemblyai: 'hi' }, // Gujarati
  bn: { google: 'bn-IN', azure: 'bn-IN', assemblyai: 'hi' }, // Bengali
  ta: { google: 'ta-IN', azure: 'ta-IN', assemblyai: 'hi' }, // Tamil
  te: { google: 'te-IN', azure: 'te-IN', assemblyai: 'hi' }  // Telugu
};

/**
 * Convert audio to text using Speech-to-Text with language support
 * @param {string} audioUrl - URL of audio file
 * @param {string} languageCode - Language code (hi, en, mr, gu, bn, ta, te)
 */
export async function transcribeAudioWithLanguage(audioUrl, languageCode = 'hi') {
  try {
    const langCodes = SPEECH_LANGUAGE_CODES[languageCode] || SPEECH_LANGUAGE_CODES['hi'];
    
    // Option 1: Google Speech-to-Text
    if (process.env.GOOGLE_SPEECH_API_KEY) {
      return await googleSpeechToTextMultiLang(audioUrl, langCodes.google);
    }
    
    // Option 2: Azure Speech Services
    if (process.env.AZURE_SPEECH_KEY) {
      return await azureSpeechToTextMultiLang(audioUrl, langCodes.azure);
    }
    
    // Option 3: AssemblyAI
    if (process.env.ASSEMBLYAI_API_KEY) {
      return await assemblyAISpeechToText(audioUrl);
    }
    
    // Fallback: Return empty (manual transcription needed)
    console.warn('⚠️ No speech-to-text API configured');
    return { success: false, text: '', error: 'No STT API configured' };
    
  } catch (error) {
    console.error('❌ Transcription error:', error);
    return { success: false, text: '', error: error.message };
  }
}

/**
 * Google Speech-to-Text API with multi-language support
 */
async function googleSpeechToTextMultiLang(audioUrl, languageCode = 'hi-IN') {
  try {
    // Download audio file
    const audioResponse = await axios.get(audioUrl, { responseType: 'arraybuffer' });
    const audioBase64 = Buffer.from(audioResponse.data).toString('base64');
    
    const response = await axios.post(
      `https://speech.googleapis.com/v1/speech:recognize?key=${process.env.GOOGLE_SPEECH_API_KEY}`,
      {
        config: {
          encoding: 'LINEAR16',
          sampleRateHertz: 8000,
          languageCode: languageCode,
          alternativeLanguageCodes: ['en-IN', 'hi-IN'],  // Fallback languages
          enableAutomaticPunctuation: true,
          model: 'default'
        },
        audio: {
          content: audioBase64
        }
      }
    );
    
    const transcription = response.data.results
      ?.map(r => r.alternatives[0].transcript)
      .join(' ') || '';
    
    return { success: true, text: transcription, language: languageCode };
    
  } catch (error) {
    console.error('Google STT Error:', error.response?.data || error.message);
    return { success: false, text: '', error: error.message };
  }
}

/**
 * Azure Speech-to-Text with multi-language support
 */
async function azureSpeechToTextMultiLang(audioUrl, languageCode = 'hi-IN') {
  try {
    // Download audio
    const audioResponse = await axios.get(audioUrl, { responseType: 'arraybuffer' });
    
    const response = await axios.post(
      `https://${process.env.AZURE_SPEECH_REGION}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=${languageCode}`,
      audioResponse.data,
      {
        headers: {
          'Ocp-Apim-Subscription-Key': process.env.AZURE_SPEECH_KEY,
          'Content-Type': 'audio/wav'
        }
      }
    );
    
    return { 
      success: true, 
      text: response.data.DisplayText || '', 
      language: languageCode 
    };
    
  } catch (error) {
    console.error('Azure STT Error:', error.response?.data || error.message);
    return { success: false, text: '', error: error.message };
  }
}

/**
 * Convert audio to text using Google Speech-to-Text
 * (If Exotel transcription is not available)
 */
export async function transcribeAudio(audioUrl) {
  try {
    // Option 1: Google Speech-to-Text
    if (process.env.GOOGLE_SPEECH_API_KEY) {
      return await googleSpeechToText(audioUrl);
    }
    
    // Option 2: Azure Speech Services
    if (process.env.AZURE_SPEECH_KEY) {
      return await azureSpeechToText(audioUrl);
    }
    
    // Option 3: AssemblyAI (has Hindi support)
    if (process.env.ASSEMBLYAI_API_KEY) {
      return await assemblyAISpeechToText(audioUrl);
    }
    
    // Fallback: Return empty (manual transcription needed)
    console.warn('⚠️ No speech-to-text API configured');
    return { success: false, text: '', error: 'No STT API configured' };
    
  } catch (error) {
    console.error('❌ Transcription error:', error);
    return { success: false, text: '', error: error.message };
  }
}

/**
 * Google Speech-to-Text API
 */
async function googleSpeechToText(audioUrl) {
  try {
    // Download audio file
    const audioResponse = await axios.get(audioUrl, { responseType: 'arraybuffer' });
    const audioBase64 = Buffer.from(audioResponse.data).toString('base64');
    
    const response = await axios.post(
      `https://speech.googleapis.com/v1/speech:recognize?key=${process.env.GOOGLE_SPEECH_API_KEY}`,
      {
        config: {
          encoding: 'LINEAR16',
          sampleRateHertz: 8000,
          languageCode: 'hi-IN',  // Hindi
          alternativeLanguageCodes: ['en-IN'],  // Also detect English
          enableAutomaticPunctuation: true
        },
        audio: {
          content: audioBase64
        }
      }
    );
    
    const transcription = response.data.results
      ?.map(r => r.alternatives[0].transcript)
      .join(' ') || '';
    
    return { success: true, text: transcription };
    
  } catch (error) {
    console.error('Google STT Error:', error.response?.data || error.message);
    return { success: false, text: '', error: error.message };
  }
}

/**
 * AssemblyAI Speech-to-Text (Good Hindi support)
 */
async function assemblyAISpeechToText(audioUrl) {
  try {
    // Step 1: Submit for transcription
    const submitResponse = await axios.post(
      'https://api.assemblyai.com/v2/transcript',
      {
        audio_url: audioUrl,
        language_code: 'hi'  // Hindi
      },
      {
        headers: {
          'Authorization': process.env.ASSEMBLYAI_API_KEY,
          'Content-Type': 'application/json'
        }
      }
    );
    
    const transcriptId = submitResponse.data.id;
    
    // Step 2: Poll for completion
    let transcript = null;
    while (!transcript) {
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      const pollResponse = await axios.get(
        `https://api.assemblyai.com/v2/transcript/${transcriptId}`,
        {
          headers: { 'Authorization': process.env.ASSEMBLYAI_API_KEY }
        }
      );
      
      if (pollResponse.data.status === 'completed') {
        transcript = pollResponse.data.text;
      } else if (pollResponse.data.status === 'error') {
        throw new Error(pollResponse.data.error);
      }
    }
    
    return { success: true, text: transcript };
    
  } catch (error) {
    console.error('AssemblyAI Error:', error.message);
    return { success: false, text: '', error: error.message };
  }
}

// ═══════════════════════════════════════════════════════════════
// UTILITY FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Extract location from Hindi/English text
 */
function extractLocationFromText(text) {
  const result = {
    raw: text,
    area: null,
    wardNumber: null
  };
  
  // Ward patterns (Hindi + English)
  const wardPatterns = [
    /(?:ward|वार्ड|वॉर्ड)\s*(?:no\.?|number|नंबर|नम्बर)?\s*(\d+)/i,
    /(?:sector|सेक्टर)\s*(\d+)/i,
    /(?:mohalla|मोहल्ला|मुहल्ला)\s+(\S+)/i,
    /(?:colony|कॉलोनी)\s+(\S+)/i,
    /(?:area|एरिया|इलाका)\s+(\S+)/i
  ];
  
  for (const pattern of wardPatterns) {
    const match = text.match(pattern);
    if (match) {
      if (/\d+/.test(match[1])) {
        result.wardNumber = match[1];
        result.area = `Ward ${match[1]}`;
      } else {
        result.area = match[1];
      }
      break;
    }
  }
  
  // If no structured location found, use first part of text
  if (!result.area) {
    result.area = text.split(/[,।\.]/)[ 0].trim().slice(0, 50);
  }
  
  return result;
}

/**
 * Normalize phone number
 */
function normalizePhone(phone) {
  if (!phone) return phone;
  let cleaned = phone.toString().replace(/\D/g, '');
  if (cleaned.startsWith('91') && cleaned.length === 12) {
    return '+' + cleaned;
  }
  if (cleaned.length === 10) {
    return '+91' + cleaned;
  }
  return '+91' + cleaned.slice(-10);
}

/**
 * Make outbound call (for follow-up)
 */
export async function makeOutboundCall(toNumber, message) {
  if (!IVR_CONFIG.exotel.sid) {
    console.warn('⚠️ Exotel not configured');
    return { success: false, error: 'Exotel not configured' };
  }
  
  try {
    const auth = Buffer.from(
      `${IVR_CONFIG.exotel.apiKey}:${IVR_CONFIG.exotel.apiToken}`
    ).toString('base64');
    
    const response = await axios.post(
      `https://${IVR_CONFIG.exotel.subdomain}/v1/Accounts/${IVR_CONFIG.exotel.sid}/Calls/connect`,
      {
        From: IVR_CONFIG.exotel.callerId,
        To: toNumber,
        CallerId: IVR_CONFIG.exotel.callerId,
        Url: `${process.env.API_URL}/api/ivr/outbound-flow`
      },
      {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );
    
    return { success: true, callSid: response.data.Call.Sid };
    
  } catch (error) {
    console.error('Outbound call error:', error.response?.data || error.message);
    return { success: false, error: error.message };
  }
}

// Export
export default {
  // Welcome & Menu
  getWelcomeResponse,
  getLanguageMenuResponse,
  
  // Language handling
  handleLanguageSelection,
  handleRecordConfirm,
  getRecordingPrompt,
  getConfirmationMessage,
  getErrorMessage,
  
  // Recording & Processing
  handleRecording,
  processVoiceComplaint,
  
  // Text classification
  classifyComplaintText,
  
  // Speech-to-Text
  transcribeAudioWithLanguage,
  
  // Outbound calls
  makeOutboundCall,
  
  // Constants
  LANGUAGES,
  CATEGORY_KEYWORDS,
  CATEGORY_TO_DEPARTMENT,
  VOICE_PROMPTS
};
