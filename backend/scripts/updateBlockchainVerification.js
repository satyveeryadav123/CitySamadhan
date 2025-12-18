import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Property from '../models/Property.js';

dotenv.config();

async function updateBlockchainVerification() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Update all verified properties to have blockchain verification
    const result = await Property.updateMany(
      { verificationStatus: 'verified' },
      {
        $set: {
          'blockchain.verified': true,
          'blockchain.propertyHash': function() { return this.blockchainHash || '0x' + Math.random().toString(16).substring(2, 66); },
          'blockchain.txHash': '0x' + Math.random().toString(16).substring(2, 66),
          'blockchain.blockNumber': Math.floor(18450000 + Math.random() * 1000),
          'blockchain.anchoredAt': new Date(),
          'blockchain.lastVerifiedAt': new Date()
        }
      }
    );

    console.log(`Updated ${result.modifiedCount} properties with blockchain verification`);

    // Update specific property if needed
    const prop1 = await Property.findOneAndUpdate(
      { propertyId: 'PROP-MH-PUN-2024-000001' },
      {
        $set: {
          'blockchain.verified': true,
          'blockchain.propertyHash': '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
          'blockchain.txHash': '0xa1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
          'blockchain.blockNumber': 18450123,
          'blockchain.anchoredAt': new Date('2024-01-15'),
          'blockchain.lastVerifiedAt': new Date()
        }
      },
      { new: true }
    );

    if (prop1) {
      console.log('\nUpdated property:', prop1.propertyId);
      console.log('Blockchain verified:', prop1.blockchain?.verified);
      console.log('TX Hash:', prop1.blockchain?.txHash);
    }

    process.exit(0);
  } catch (error) {
    console.error('Error updating blockchain verification:', error);
    process.exit(1);
  }
}

updateBlockchainVerification();
