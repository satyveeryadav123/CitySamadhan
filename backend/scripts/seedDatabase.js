import mongoose from 'mongoose';
import Role from '../models/Role.js';
import Department from '../models/Department.js';
import ComplaintCategory from '../models/ComplaintCategory.js';
import User from '../models/User.js';
import dotenv from 'dotenv';

dotenv.config();

const seedDatabase = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await Role.deleteMany({});
    await Department.deleteMany({});
    await ComplaintCategory.deleteMany({});
    await User.deleteMany({});
    console.log('Cleared existing data');

    // Seed Roles
    const roles = [
      {
        name: 'citizen',
        displayName: 'Citizen',
        description: 'Regular citizen user',
        level: 1,
        permissions: {
          complaints: { create: true, read: true, update: false, delete: false, assign: false, bulkActions: false },
          users: { create: false, read: false, update: false, delete: false, manageRoles: false },
          departments: { manage: false, viewReports: false },
          landRegistry: { create: true, approve: false, verify: false, viewAll: false },
          system: { viewLogs: false, manageSettings: false, accessBlockchain: false }
        }
      },
      {
        name: 'call_center_agent',
        displayName: 'Call Center Agent',
        description: 'Handles phone and IVR complaints',
        level: 2,
        permissions: {
          complaints: { create: true, read: true, update: true, delete: false, assign: false, bulkActions: false },
          users: { create: false, read: true, update: false, delete: false, manageRoles: false },
          departments: { manage: false, viewReports: false },
          landRegistry: { create: false, approve: false, verify: false, viewAll: false },
          system: { viewLogs: false, manageSettings: false, accessBlockchain: false }
        }
      },
      {
        name: 'field_worker',
        displayName: 'Field Worker',
        description: 'On-ground complaint resolution',
        level: 3,
        permissions: {
          complaints: { create: false, read: true, update: true, delete: false, assign: false, bulkActions: false },
          users: { create: false, read: false, update: false, delete: false, manageRoles: false },
          departments: { manage: false, viewReports: false },
          landRegistry: { create: false, approve: false, verify: true, viewAll: false },
          system: { viewLogs: false, manageSettings: false, accessBlockchain: false }
        }
      },
      // Land Registry Specific Roles
      {
        name: 'surveyor',
        displayName: 'Land Surveyor',
        description: 'Performs land survey and verification',
        level: 4,
        permissions: {
          complaints: { create: false, read: false, update: false, delete: false, assign: false, bulkActions: false },
          users: { create: false, read: true, update: false, delete: false, manageRoles: false },
          departments: { manage: false, viewReports: true },
          landRegistry: { create: false, approve: true, verify: true, viewAll: true },
          system: { viewLogs: false, manageSettings: false, accessBlockchain: false }
        }
      },
      {
        name: 'sub_registrar',
        displayName: 'Sub Registrar',
        description: 'Handles property registration at sub-registrar office',
        level: 5,
        permissions: {
          complaints: { create: false, read: false, update: false, delete: false, assign: false, bulkActions: false },
          users: { create: false, read: true, update: false, delete: false, manageRoles: false },
          departments: { manage: false, viewReports: true },
          landRegistry: { create: false, approve: true, verify: true, viewAll: true },
          system: { viewLogs: true, manageSettings: false, accessBlockchain: false }
        }
      },
      {
        name: 'tehsildar',
        displayName: 'Tehsildar',
        description: 'Revenue officer for land mutations',
        level: 6,
        permissions: {
          complaints: { create: false, read: false, update: false, delete: false, assign: false, bulkActions: false },
          users: { create: false, read: true, update: false, delete: false, manageRoles: false },
          departments: { manage: false, viewReports: true },
          landRegistry: { create: true, approve: true, verify: true, viewAll: true },
          system: { viewLogs: true, manageSettings: false, accessBlockchain: false }
        }
      },
      {
        name: 'land_registry',
        displayName: 'Land Registry Officer',
        description: 'Land registry department officer',
        level: 5,
        permissions: {
          complaints: { create: true, read: true, update: true, delete: false, assign: true, bulkActions: false },
          users: { create: false, read: true, update: false, delete: false, manageRoles: false },
          departments: { manage: false, viewReports: true },
          landRegistry: { create: true, approve: true, verify: true, viewAll: true },
          system: { viewLogs: true, manageSettings: false, accessBlockchain: false }
        }
      },
      {
        name: 'department_officer',
        displayName: 'Department Officer',
        description: 'Department-level complaint management',
        level: 4,
        permissions: {
          complaints: { create: true, read: true, update: true, delete: false, assign: true, bulkActions: false },
          users: { create: false, read: true, update: false, delete: false, manageRoles: false },
          departments: { manage: false, viewReports: true },
          landRegistry: { create: false, approve: false, verify: true, viewAll: false },
          system: { viewLogs: false, manageSettings: false, accessBlockchain: false }
        }
      },
      {
        name: 'department_head',
        displayName: 'Department Head',
        description: 'Head of department',
        level: 5,
        permissions: {
          complaints: { create: true, read: true, update: true, delete: true, assign: true, bulkActions: true },
          users: { create: true, read: true, update: true, delete: false, manageRoles: false },
          departments: { manage: true, viewReports: true },
          landRegistry: { create: false, approve: true, verify: true, viewAll: true },
          system: { viewLogs: true, manageSettings: false, accessBlockchain: false }
        }
      },
      {
        name: 'ward_admin',
        displayName: 'Ward Administrator',
        description: 'Ward-level administration',
        level: 6,
        permissions: {
          complaints: { create: true, read: true, update: true, delete: true, assign: true, bulkActions: true },
          users: { create: true, read: true, update: true, delete: true, manageRoles: false },
          departments: { manage: true, viewReports: true },
          landRegistry: { create: false, approve: true, verify: true, viewAll: true },
          system: { viewLogs: true, manageSettings: false, accessBlockchain: false }
        }
      },
      {
        name: 'city_admin',
        displayName: 'City Administrator',
        description: 'City-wide administration',
        level: 7,
        permissions: {
          complaints: { create: true, read: true, update: true, delete: true, assign: true, bulkActions: true },
          users: { create: true, read: true, update: true, delete: true, manageRoles: true },
          departments: { manage: true, viewReports: true },
          landRegistry: { create: true, approve: true, verify: true, viewAll: true },
          system: { viewLogs: true, manageSettings: true, accessBlockchain: false }
        }
      },
      {
        name: 'system_admin',
        displayName: 'System Administrator',
        description: 'Technical system administration',
        level: 8,
        permissions: {
          complaints: { create: true, read: true, update: true, delete: true, assign: true, bulkActions: true },
          users: { create: true, read: true, update: true, delete: true, manageRoles: true },
          departments: { manage: true, viewReports: true },
          landRegistry: { create: true, approve: true, verify: true, viewAll: true },
          system: { viewLogs: true, manageSettings: true, accessBlockchain: true }
        }
      },
      {
        name: 'super_admin',
        displayName: 'Super Administrator',
        description: 'Full system access',
        level: 9,
        permissions: {
          complaints: { create: true, read: true, update: true, delete: true, assign: true, bulkActions: true },
          users: { create: true, read: true, update: true, delete: true, manageRoles: true },
          departments: { manage: true, viewReports: true },
          landRegistry: { create: true, approve: true, verify: true, viewAll: true },
          system: { viewLogs: true, manageSettings: true, accessBlockchain: true }
        }
      }
    ];

    const createdRoles = await Role.insertMany(roles);
    console.log('✅ Seeded 13 roles (including land registry officials)');

    // Seed Departments
    const departments = [
      { name: 'Water Supply', code: 'WATER', description: 'Water supply and distribution', smsKeywords: ['WATER', 'PANI'], ivrMenuOption: 1 },
      { name: 'Sanitation', code: 'SANIT', description: 'Waste management and cleanliness', smsKeywords: ['GARBAGE', 'WASTE', 'SAFAI'], ivrMenuOption: 2 },
      { name: 'Roads & Infrastructure', code: 'ROADS', description: 'Road maintenance and repairs', smsKeywords: ['ROAD', 'POTHOLE', 'SADAK'], ivrMenuOption: 3 },
      { name: 'Street Lighting', code: 'LIGHT', description: 'Street lights and illumination', smsKeywords: ['LIGHT', 'LAMP', 'BATTI'], ivrMenuOption: 4 },
      { name: 'Public Health', code: 'HEALTH', description: 'Public health and sanitation', smsKeywords: ['HEALTH', 'SWASTHYA'], ivrMenuOption: 5 },
      { name: 'Building & Planning', code: 'BUILD', description: 'Building permissions and planning', smsKeywords: ['BUILDING', 'CONSTRUCTION'], ivrMenuOption: 6 },
      { name: 'Property Tax', code: 'TAX', description: 'Property tax collection', smsKeywords: ['TAX', 'KAR'], ivrMenuOption: 7 },
      { name: 'Birth & Death Registration', code: 'VITAL', description: 'Vital statistics registration', smsKeywords: ['BIRTH', 'DEATH'], ivrMenuOption: 8 },
      { name: 'Public Grievance', code: 'GRIEV', description: 'General public grievances', smsKeywords: ['COMPLAINT', 'SHIKAYAT'], ivrMenuOption: 9 },
      { name: 'Land Registry', code: 'LAND', description: 'Land registration and mutations', smsKeywords: ['LAND', 'PROPERTY', 'JAMEEN'], ivrMenuOption: 10 },
      { name: 'Electricity', code: 'ELEC', description: 'Electricity supply issues', smsKeywords: ['ELECTRICITY', 'POWER', 'BIJLI'], ivrMenuOption: 11 },
      { name: 'Parks & Gardens', code: 'PARKS', description: 'Public parks maintenance', smsKeywords: ['PARK', 'GARDEN', 'UDYAN'], ivrMenuOption: 12 }
    ];

    const createdDepartments = await Department.insertMany(departments);
    console.log('✅ Seeded 12 departments');

    // Seed Complaint Categories
    const categories = [
      { name: 'Water Leakage', department: createdDepartments[0]._id, description: 'Pipeline leaks', defaultPriority: 'P2', smsKeywords: ['LEAK'], slaHours: 24 },
      { name: 'No Water Supply', department: createdDepartments[0]._id, description: 'Complete water cutoff', defaultPriority: 'P1', smsKeywords: ['NOWATER'], slaHours: 4 },
      { name: 'Garbage Not Collected', department: createdDepartments[1]._id, description: 'Waste collection pending', defaultPriority: 'P2', smsKeywords: ['GARBAGE'], slaHours: 24 },
      { name: 'Pothole on Road', department: createdDepartments[2]._id, description: 'Road damage', defaultPriority: 'P3', smsKeywords: ['POTHOLE'], slaHours: 72 },
      { name: 'Street Light Not Working', department: createdDepartments[3]._id, description: 'Non-functional streetlight', defaultPriority: 'P3', smsKeywords: ['LIGHTOUT'], slaHours: 48 },
      { name: 'Drainage Blockage', department: createdDepartments[1]._id, description: 'Blocked drainage system', defaultPriority: 'P2', smsKeywords: ['DRAIN'], slaHours: 24 }
    ];

    await ComplaintCategory.insertMany(categories);
    console.log('✅ Seeded complaint categories');

    // Create test users for all roles
    const superAdminRole = createdRoles.find(r => r.name === 'super_admin');
    const systemAdminRole = createdRoles.find(r => r.name === 'system_admin');
    const cityAdminRole = createdRoles.find(r => r.name === 'city_admin');
    const wardAdminRole = createdRoles.find(r => r.name === 'ward_admin');
    const deptHeadRole = createdRoles.find(r => r.name === 'department_head');
    const deptOfficerRole = createdRoles.find(r => r.name === 'department_officer');
    const fieldWorkerRole = createdRoles.find(r => r.name === 'field_worker');
    const callCenterRole = createdRoles.find(r => r.name === 'call_center_agent');
    const citizenRole = createdRoles.find(r => r.name === 'citizen');
    const landRegistryRole = createdRoles.find(r => r.name === 'land_registry');
    const tehsildarRole = createdRoles.find(r => r.name === 'tehsildar');
    const surveyorRole = createdRoles.find(r => r.name === 'surveyor');

    // Water Supply Department
    const waterDept = createdDepartments.find(d => d.code === 'WATER');
    // Sanitation Department
    const sanitDept = createdDepartments.find(d => d.code === 'SANIT');
    // Roads Department
    const roadsDept = createdDepartments.find(d => d.code === 'ROADS');
    // Land Registry Department
    const landDept = createdDepartments.find(d => d.code === 'LAND');

    const testUsers = [
      // Super Admin
      {
        name: 'Super Admin',
        phone: '9999999999',
        email: 'superadmin@citysamadhan.in',
        password: 'Super@123',
        authMethod: 'password',
        role: superAdminRole._id,
        isVerified: { phone: true, email: true, aadhaar: false },
        language: 'en'
      },
      // System Admin
      {
        name: 'System Admin',
        phone: '9999999998',
        email: 'sysadmin@citysamadhan.in',
        password: 'System@123',
        authMethod: 'password',
        role: systemAdminRole._id,
        isVerified: { phone: true, email: true, aadhaar: false },
        language: 'en'
      },
      // City Admin
      {
        name: 'City Administrator',
        phone: '9999999997',
        email: 'cityadmin@citysamadhan.in',
        password: 'City@123',
        authMethod: 'password',
        role: cityAdminRole._id,
        isVerified: { phone: true, email: true, aadhaar: false },
        language: 'en'
      },
      // Ward Admin
      {
        name: 'Ward Administrator',
        phone: '9999999996',
        email: 'wardadmin@citysamadhan.in',
        password: 'Ward@123',
        authMethod: 'password',
        role: wardAdminRole._id,
        isVerified: { phone: true, email: true, aadhaar: false },
        language: 'en'
      },
      // Department Heads
      {
        name: 'Water Dept Head',
        phone: '9888888881',
        email: 'waterhead@citysamadhan.in',
        password: 'DeptHead@123',
        authMethod: 'password',
        role: deptHeadRole._id,
        department: waterDept._id,
        isVerified: { phone: true, email: true, aadhaar: false },
        language: 'en'
      },
      {
        name: 'Sanitation Dept Head',
        phone: '9888888882',
        email: 'sanithead@citysamadhan.in',
        password: 'DeptHead@123',
        authMethod: 'password',
        role: deptHeadRole._id,
        department: sanitDept._id,
        isVerified: { phone: true, email: true, aadhaar: false },
        language: 'en'
      },
      {
        name: 'Roads Dept Head',
        phone: '9888888883',
        email: 'roadshead@citysamadhan.in',
        password: 'DeptHead@123',
        authMethod: 'password',
        role: deptHeadRole._id,
        department: roadsDept._id,
        isVerified: { phone: true, email: true, aadhaar: false },
        language: 'en'
      },
      // Department Officers
      {
        name: 'Water Dept Officer',
        phone: '9777777771',
        email: 'waterofficer@citysamadhan.in',
        password: 'Officer@123',
        authMethod: 'password',
        role: deptOfficerRole._id,
        department: waterDept._id,
        isVerified: { phone: true, email: true, aadhaar: false },
        language: 'en'
      },
      {
        name: 'Sanitation Dept Officer',
        phone: '9777777772',
        email: 'sanitofficer@citysamadhan.in',
        password: 'Officer@123',
        authMethod: 'password',
        role: deptOfficerRole._id,
        department: sanitDept._id,
        isVerified: { phone: true, email: true, aadhaar: false },
        language: 'en'
      },
      {
        name: 'Roads Dept Officer',
        phone: '9777777773',
        email: 'roadsofficer@citysamadhan.in',
        password: 'Officer@123',
        authMethod: 'password',
        role: deptOfficerRole._id,
        department: roadsDept._id,
        isVerified: { phone: true, email: true, aadhaar: false },
        language: 'en'
      },
      // Field Workers
      {
        name: 'Water Field Worker',
        phone: '9666666661',
        email: 'waterworker@citysamadhan.in',
        password: 'Worker@123',
        authMethod: 'password',
        role: fieldWorkerRole._id,
        department: waterDept._id,
        isVerified: { phone: true, email: true, aadhaar: false },
        language: 'en'
      },
      {
        name: 'Sanitation Field Worker',
        phone: '9666666662',
        email: 'sanitworker@citysamadhan.in',
        password: 'Worker@123',
        authMethod: 'password',
        role: fieldWorkerRole._id,
        department: sanitDept._id,
        isVerified: { phone: true, email: true, aadhaar: false },
        language: 'en'
      },
      {
        name: 'Roads Field Worker',
        phone: '9666666663',
        email: 'roadsworker@citysamadhan.in',
        password: 'Worker@123',
        authMethod: 'password',
        role: fieldWorkerRole._id,
        department: roadsDept._id,
        isVerified: { phone: true, email: true, aadhaar: false },
        language: 'en'
      },
      // Call Center Agent
      {
        name: 'Call Center Agent 1',
        phone: '9555555551',
        email: 'callcenter1@citysamadhan.in',
        password: 'CallCenter@123',
        authMethod: 'password',
        role: callCenterRole._id,
        isVerified: { phone: true, email: true, aadhaar: false },
        language: 'en'
      },
      {
        name: 'Call Center Agent 2',
        phone: '9555555552',
        email: 'callcenter2@citysamadhan.in',
        password: 'CallCenter@123',
        authMethod: 'password',
        role: callCenterRole._id,
        isVerified: { phone: true, email: true, aadhaar: false },
        language: 'hi'
      },
      // Land Registry Officials
      {
        name: 'Land Registry Officer',
        phone: '9444444441',
        email: 'landofficer@citysamadhan.in',
        password: 'Land@123',
        authMethod: 'password',
        role: landRegistryRole._id,
        department: landDept._id,
        isVerified: { phone: true, email: true, aadhaar: false },
        language: 'en'
      },
      {
        name: 'Tehsildar',
        phone: '9444444442',
        email: 'tehsildar@citysamadhan.in',
        password: 'Tehsil@123',
        authMethod: 'password',
        role: tehsildarRole._id,
        department: landDept._id,
        isVerified: { phone: true, email: true, aadhaar: false },
        language: 'en'
      },
      {
        name: 'Land Surveyor',
        phone: '9444444443',
        email: 'surveyor@citysamadhan.in',
        password: 'Survey@123',
        authMethod: 'password',
        role: surveyorRole._id,
        department: landDept._id,
        isVerified: { phone: true, email: true, aadhaar: false },
        language: 'en'
      },
      // Citizens
      {
        name: 'Test Citizen 1',
        phone: '9111111111',
        email: 'citizen1@gmail.com',
        password: 'Citizen@123',
        authMethod: 'password',
        role: citizenRole._id,
        isVerified: { phone: true, email: true, aadhaar: false },
        language: 'en'
      },
      {
        name: 'Test Citizen 2',
        phone: '9111111112',
        email: 'citizen2@gmail.com',
        password: 'Citizen@123',
        authMethod: 'password',
        role: citizenRole._id,
        isVerified: { phone: true, email: true, aadhaar: false },
        language: 'hi'
      }
    ];

    // Create all users
    for (const userData of testUsers) {
      await User.create(userData);
    }
    console.log('✅ Created all test users');

    console.log('\n🎉 Database seeded successfully!');
    console.log('\n========================================');
    console.log('       TEST USER CREDENTIALS');
    console.log('========================================\n');
    
    console.log('🔴 ADMIN ROLES:');
    console.log('----------------------------------------');
    console.log('Super Admin:    9999999999 / Super@123');
    console.log('System Admin:   9999999998 / System@123');
    console.log('City Admin:     9999999997 / City@123');
    console.log('Ward Admin:     9999999996 / Ward@123');
    
    console.log('\n🟠 DEPARTMENT HEADS:');
    console.log('----------------------------------------');
    console.log('Water Head:     9888888881 / DeptHead@123');
    console.log('Sanitation Head:9888888882 / DeptHead@123');
    console.log('Roads Head:     9888888883 / DeptHead@123');
    
    console.log('\n🟡 DEPARTMENT OFFICERS:');
    console.log('----------------------------------------');
    console.log('Water Officer:  9777777771 / Officer@123');
    console.log('Sanit Officer:  9777777772 / Officer@123');
    console.log('Roads Officer:  9777777773 / Officer@123');
    
    console.log('\n🟢 FIELD WORKERS:');
    console.log('----------------------------------------');
    console.log('Water Worker:   9666666661 / Worker@123');
    console.log('Sanit Worker:   9666666662 / Worker@123');
    console.log('Roads Worker:   9666666663 / Worker@123');
    
    console.log('\n🔵 CALL CENTER:');
    console.log('----------------------------------------');
    console.log('Agent 1:        9555555551 / CallCenter@123');
    console.log('Agent 2:        9555555552 / CallCenter@123');
    
    console.log('\n🟣 LAND REGISTRY:');
    console.log('----------------------------------------');
    console.log('Land Officer:   9444444441 / Land@123');
    console.log('Tehsildar:      9444444442 / Tehsil@123');
    console.log('Surveyor:       9444444443 / Survey@123');
    
    console.log('\n⚪ CITIZENS:');
    console.log('----------------------------------------');
    console.log('Citizen 1:      9111111111 / Citizen@123');
    console.log('Citizen 2:      9111111112 / Citizen@123');
    console.log('\n========================================\n');
    
    mongoose.connection.close();
  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  }
};

seedDatabase();
