import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Seed SMS-related departments for CitySamadhan
 * Run: node scripts/seedSMSDepartments.js
 */

// Department Schema (inline for standalone script)
const departmentSchema = new mongoose.Schema({
  name: String,
  code: { type: String, unique: true },
  description: String,
  smsKeywords: [String],
  contactEmail: String,
  contactPhone: String,
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

const Department = mongoose.models.Department || mongoose.model('Department', departmentSchema);

// SMS Departments Data
const smsDepartments = [
  {
    name: 'Water Supply Department',
    code: 'WATER',
    description: 'Handles water supply, leakage, and pipeline issues',
    smsKeywords: ['WATER', 'PAANI', 'पानी', 'JAL', 'जल'],
    contactEmail: 'water@citysamadhan.gov.in',
    contactPhone: '1800-XXX-WATER'
  },
  {
    name: 'Sanitation Department',
    code: 'SANITATION',
    description: 'Handles cleaning, sanitation, and hygiene issues',
    smsKeywords: ['SAFAI', 'सफाई', 'CLEAN', 'SANITATION'],
    contactEmail: 'sanitation@citysamadhan.gov.in',
    contactPhone: '1800-XXX-SAFAI'
  },
  {
    name: 'Public Works Department',
    code: 'PWD',
    description: 'Handles roads, bridges, and infrastructure issues',
    smsKeywords: ['ROAD', 'SADAK', 'सड़क', 'POTHOLE', 'BRIDGE'],
    contactEmail: 'pwd@citysamadhan.gov.in',
    contactPhone: '1800-XXX-ROAD'
  },
  {
    name: 'Electrical Department',
    code: 'ELECTRICAL',
    description: 'Handles electricity, streetlight, and power issues',
    smsKeywords: ['LIGHT', 'BIJLI', 'बिजली', 'ELECTRICITY', 'POWER'],
    contactEmail: 'electrical@citysamadhan.gov.in',
    contactPhone: '1800-XXX-BIJLI'
  },
  {
    name: 'Health Department',
    code: 'HEALTH',
    description: 'Handles garbage collection, waste management, and health hazards',
    smsKeywords: ['GARBAGE', 'KACHRA', 'कचरा', 'WASTE', 'HEALTH'],
    contactEmail: 'health@citysamadhan.gov.in',
    contactPhone: '1800-XXX-HEALTH'
  },
  {
    name: 'Drainage Department',
    code: 'DRAINAGE',
    description: 'Handles drainage, sewage, and waterlogging issues',
    smsKeywords: ['NALI', 'नाली', 'DRAIN', 'SEWAGE', 'WATERLOG'],
    contactEmail: 'drainage@citysamadhan.gov.in',
    contactPhone: '1800-XXX-NALI'
  }
];

// Main seeder function
async function seedSMSDepartments() {
  try {
    // Connect to MongoDB
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/citysamadhan';
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB');

    // Clear existing departments (optional - comment out to keep existing)
    // await Department.deleteMany({});
    // console.log('🗑️ Cleared existing departments');

    // Insert or update departments
    for (const dept of smsDepartments) {
      const result = await Department.findOneAndUpdate(
        { code: dept.code },
        dept,
        { upsert: true, new: true }
      );
      console.log(`✅ ${result.name} (${result.code}) - ${result._id}`);
    }

    console.log('\n📋 SMS Department Seeding Complete!');
    console.log('═'.repeat(50));
    console.log('Departments created/updated:');
    smsDepartments.forEach(d => {
      console.log(`  • ${d.code}: ${d.smsKeywords.join(', ')}`);
    });
    console.log('═'.repeat(50));

  } catch (error) {
    console.error('❌ Seeding failed:', error);
  } finally {
    await mongoose.connection.close();
    console.log('\n👋 Database connection closed');
  }
}

// Run seeder
seedSMSDepartments();
