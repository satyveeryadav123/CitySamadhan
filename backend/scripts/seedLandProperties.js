import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Property from '../models/Property.js';

dotenv.config();

const sampleProperties = [
  {
    propertyId: 'PROP-MH-PUN-2024-000001',
    surveyNumber: '123/4A',
    subSurveyNumber: '4A',
    propertyType: 'residential',
    landUse: 'built',
    area: {
      value: 2500,
      unit: 'sq_feet'
    },
    location: {
      state: 'Maharashtra',
      district: 'Pune',
      taluk: 'Haveli',
      village: 'Kothrud',
      ward: 'Ward 12',
      locality: 'Karve Nagar',
      address: 'Plot No. 45, Karve Nagar, Kothrud',
      pincode: '411038'
    },
    owner: null, // Will be set to first citizen user
    marketValue: 8500000,
    guidanceValue: 7500000,
    encumbrance: {
      hasEncumbrance: false,
      details: '',
      mortgageTo: '',
      mortgageAmount: 0
    },
    verificationStatus: 'verified',
    blockchainHash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
    blockchain: {
      propertyHash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
      txHash: '0xa1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
      blockNumber: 18450123,
      verified: true,
      anchoredAt: new Date('2024-01-15'),
      lastVerifiedAt: new Date('2024-01-15')
    },
    verifiedBy: null,
    verifiedAt: new Date('2024-01-15'),
    notes: 'Residential plot with approved construction'
  },
  {
    propertyId: 'PROP-MH-MUM-2024-000002',
    surveyNumber: '567/8B',
    subSurveyNumber: '8B',
    propertyType: 'commercial',
    landUse: 'built',
    area: {
      value: 5000,
      unit: 'sq_feet'
    },
    location: {
      state: 'Maharashtra',
      district: 'Mumbai',
      taluk: 'Andheri',
      village: 'Andheri East',
      ward: 'Ward 3',
      locality: 'MIDC',
      address: 'Shop No. 12, MIDC Industrial Area, Andheri East',
      pincode: '400093'
    },
    owner: null,
    marketValue: 25000000,
    guidanceValue: 22000000,
    encumbrance: {
      hasEncumbrance: true,
      details: 'Bank loan mortgage',
      mortgageTo: 'HDFC Bank',
      mortgageAmount: 15000000
    },
    verificationStatus: 'verified',
    blockchainHash: '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
    blockchain: {
      propertyHash: '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
      txHash: '0xb2c3d4e5f6a7b2c3d4e5f6a7b2c3d4e5f6a7b2c3d4e5f6a7b2c3d4e5f6a7b2c3',
      blockNumber: 18450245,
      verified: true,
      anchoredAt: new Date('2024-02-20'),
      lastVerifiedAt: new Date('2024-02-20')
    },
    verifiedBy: null,
    verifiedAt: new Date('2024-02-20'),
    notes: 'Commercial property with active mortgage'
  },
  {
    propertyId: 'PROP-KA-BLR-2024-000003',
    surveyNumber: '234/5C',
    subSurveyNumber: '5C',
    propertyType: 'agricultural',
    landUse: 'vacant',
    area: {
      value: 2.5,
      unit: 'acres'
    },
    location: {
      state: 'Karnataka',
      district: 'Bangalore Rural',
      taluk: 'Devanahalli',
      village: 'Devanahalli',
      ward: '',
      locality: 'Near Airport',
      address: 'Survey No. 234/5C, Devanahalli Village',
      pincode: '562110'
    },
    owner: null,
    marketValue: 12500000,
    guidanceValue: 10000000,
    encumbrance: {
      hasEncumbrance: false,
      details: '',
      mortgageTo: '',
      mortgageAmount: 0
    },
    verificationStatus: 'verified',
    blockchainHash: '0x9876543210fedcba9876543210fedcba9876543210fedcba9876543210fedcba',
    blockchain: {
      propertyHash: '0x9876543210fedcba9876543210fedcba9876543210fedcba9876543210fedcba',
      txHash: '0xc3d4e5f6a7b8c3d4e5f6a7b8c3d4e5f6a7b8c3d4e5f6a7b8c3d4e5f6a7b8c3d4',
      blockNumber: 18450567,
      verified: true,
      anchoredAt: new Date('2024-03-10'),
      lastVerifiedAt: new Date('2024-03-10')
    },
    verifiedBy: null,
    verifiedAt: new Date('2024-03-10'),
    notes: 'Agricultural land near airport, suitable for development'
  },
  {
    propertyId: 'PROP-MH-PUN-2024-000004',
    surveyNumber: '789/10D',
    subSurveyNumber: '10D',
    propertyType: 'residential',
    landUse: 'built',
    area: {
      value: 1200,
      unit: 'sq_feet'
    },
    location: {
      state: 'Maharashtra',
      district: 'Pune',
      taluk: 'Haveli',
      village: 'Kothrud',
      ward: 'Ward 12',
      locality: 'Paud Road',
      address: 'Flat 301, Sai Residency, Paud Road',
      pincode: '411038'
    },
    owner: null,
    marketValue: 6500000,
    guidanceValue: 5800000,
    encumbrance: {
      hasEncumbrance: false,
      details: '',
      mortgageTo: '',
      mortgageAmount: 0
    },
    verificationStatus: 'pending',
    blockchainHash: null,
    blockchain: {
      verified: false
    },
    verifiedBy: null,
    verifiedAt: null,
    notes: 'New apartment, verification pending'
  },
  {
    propertyId: 'PROP-DL-NEW-2024-000005',
    surveyNumber: '456/7E',
    subSurveyNumber: '7E',
    propertyType: 'commercial',
    landUse: 'built',
    area: {
      value: 3500,
      unit: 'sq_feet'
    },
    location: {
      state: 'Delhi',
      district: 'South Delhi',
      taluk: 'Saket',
      village: 'Saket',
      ward: 'Ward 5',
      locality: 'District Center',
      address: 'Shop No. 25, Saket District Center',
      pincode: '110017'
    },
    owner: null,
    marketValue: 35000000,
    guidanceValue: 32000000,
    encumbrance: {
      hasEncumbrance: false,
      details: '',
      mortgageTo: '',
      mortgageAmount: 0
    },
    verificationStatus: 'verified',
    verificationStatus: 'verified',
    blockchainHash: '0xfedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210',
    blockchain: {
      propertyHash: '0xfedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210',
      txHash: '0xd4e5f6a7b8c9d4e5f6a7b8c9d4e5f6a7b8c9d4e5f6a7b8c9d4e5f6a7b8c9d4e5',
      blockNumber: 18450789,
      verified: true,
      anchoredAt: new Date('2024-04-05'),
      lastVerifiedAt: new Date('2024-04-05')
    },
    verifiedBy: null,
    verifiedAt: new Date('2024-04-05'),
    notes: 'Premium commercial space in district center'
  }
];

async function seedLandProperties() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing properties (optional - comment out if you want to keep existing data)
    // await Property.deleteMany({});
    // console.log('Cleared existing properties');

    // Create properties
    const createdProperties = await Property.insertMany(sampleProperties);
    console.log(`Successfully created ${createdProperties.length} sample properties`);

    console.log('\n=== Sample Property IDs for Testing ===');
    createdProperties.forEach(prop => {
      console.log(`\n${prop.propertyType.toUpperCase()} - ${prop.location.locality}, ${prop.location.district}`);
      console.log(`Property ID: ${prop.propertyId}`);
      console.log(`Survey Number: ${prop.surveyNumber}`);
      console.log(`Status: ${prop.verificationStatus}`);
      console.log(`Area: ${prop.area.value} ${prop.area.unit}`);
      console.log(`Market Value: ₹${prop.marketValue.toLocaleString('en-IN')}`);
    });
    console.log('\n========================================\n');

    process.exit(0);
  } catch (error) {
    console.error('Error seeding land properties:', error);
    process.exit(1);
  }
}

seedLandProperties();
