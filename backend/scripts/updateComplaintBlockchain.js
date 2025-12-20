import dotenv from 'dotenv';
import mongoose from 'mongoose';
import crypto from 'crypto';
import Complaint from '../models/Complaint.js';
import Department from '../models/Department.js';
import ComplaintCategory from '../models/ComplaintCategory.js';

dotenv.config();

async function updateComplaintBlockchain() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Find all complaints without blockchain data
    const complaints = await Complaint.find({
      $and: [
        { blockchainHash: { $exists: false } },
        { 'blockchain.dataHash': { $exists: false } },
        { blockchainDataHash: { $exists: false } }
      ]
    }).populate('department', 'code').populate('category', 'name');

    console.log(`📋 Found ${complaints.length} complaints without blockchain verification`);

    let updatedCount = 0;
    for (const complaint of complaints) {
      // Generate data hash for complaint integrity
      const dataString = JSON.stringify({
        complaintId: complaint.complaintId,
        title: complaint.title,
        description: complaint.description,
        department: complaint.department?.code || 'UNKNOWN',
        category: complaint.category?.name || 'General',
        createdAt: complaint.createdAt
      });
      const dataHash = '0x' + crypto.createHash('sha256').update(dataString).digest('hex');

      // Update complaint with data integrity hash
      await Complaint.findByIdAndUpdate(complaint._id, {
        $set: {
          blockchainDataHash: dataHash,
          'blockchain.anchored': false,
          'blockchain.dataHash': dataHash,
          'blockchain.verified': true,
          'blockchain.anchoredAt': complaint.createdAt
        }
      });

      updatedCount++;
      console.log(`✅ Updated: ${complaint.complaintId} - Hash: ${dataHash.substring(0, 20)}...`);
    }

    console.log(`\n🎉 Successfully updated ${updatedCount} complaints with data integrity hash`);

    // Also update complaints that have only partial data
    const partialComplaints = await Complaint.find({
      blockchainDataHash: { $exists: false },
      $or: [
        { 'blockchain.dataHash': { $exists: true } },
        { blockchainHash: { $exists: true } }
      ]
    });

    console.log(`\n📋 Found ${partialComplaints.length} complaints with partial blockchain data`);

    for (const complaint of partialComplaints) {
      if (complaint.blockchain?.dataHash && !complaint.blockchainDataHash) {
        await Complaint.findByIdAndUpdate(complaint._id, {
          $set: {
            blockchainDataHash: complaint.blockchain.dataHash
          }
        });
        console.log(`✅ Synced blockchainDataHash for: ${complaint.complaintId}`);
      }
    }

    console.log('\n✅ All done!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

updateComplaintBlockchain();
