const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Connect to MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/secure_erp', {
  serverSelectionTimeoutMS: 30000,
}).then(() => {
  console.log('✅ Connected to MongoDB');
}).catch((error) => {
  console.error('❌ MongoDB connection error:', error);
  process.exit(1);
});

const createStudentSectionAccount = async () => {
  try {
    console.log('🚀 Creating Student Section Account...');
    
    // Get User collection
    const User = mongoose.connection.collection('users');
    
    // Check if Student Section account already exists
    const existingStudentSection = await User.findOne({ email: 'student.section@college.edu' });
    
    if (existingStudentSection) {
      console.log('❌ Student Section account already exists');
      console.log('Email: student.section@college.edu');
      console.log('Name:', existingStudentSection.name);
      return;
    }
    
    // Hash password
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash('StudentSection123!', salt);
    
    // Create Student Section user
    const studentSectionUser = {
      name: 'Student Section Office',
      email: 'student.section@college.edu',
      password: hashedPassword,
      role: 'student_section',
      department: 'Student Affairs',
      designation: 'Student Section Officer',
      employeeId: 'SS001',
      permissions: [
        'view_students',
        'verify_documents',
        'manage_admissions',
        'approve_enrollments',
        'view_student_profiles',
        'manage_student_records',
        'generate_reports',
        'access_blockchain_verification'
      ],
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    // Insert Student Section user
    const result = await User.insertOne(studentSectionUser);
    
    console.log('✅ Student Section Account Created Successfully!');
    console.log('');
    console.log('📋 Account Details:');
    console.log('   Name:', studentSectionUser.name);
    console.log('   Email:', studentSectionUser.email);
    console.log('   Role:', studentSectionUser.role);
    console.log('   Department:', studentSectionUser.department);
    console.log('   Designation:', studentSectionUser.designation);
    console.log('   Employee ID:', studentSectionUser.employeeId);
    console.log('   Password: StudentSection123!');
    console.log('');
    console.log('🔐 Permissions:');
    studentSectionUser.permissions.forEach((permission, index) => {
      console.log(`   ${index + 1}. ${permission}`);
    });
    console.log('');
    console.log('🎯 Student Section Capabilities:');
    console.log('   ✓ View complete student database');
    console.log('   ✓ Verify student uploaded documents');
    console.log('   ✓ Manage student admissions');
    console.log('   ✓ Approve student enrollments');
    console.log('   ✓ Access student profiles and records');
    console.log('   ✓ Generate student reports');
    console.log('   ✓ Blockchain document verification');
    console.log('   ✓ Manage student registration');
    console.log('');
    console.log('🌐 Login Credentials:');
    console.log('   URL: http://localhost:3000/login');
    console.log('   Email: student.section@college.edu');
    console.log('   Password: StudentSection123!');
    console.log('   Role: Student Section');
    
  } catch (error) {
    console.error('❌ Error creating Student Section account:', error);
  } finally {
    await mongoose.connection.close();
    console.log('📚 Database connection closed');
  }
};

// Wait for connection to be ready
mongoose.connection.once('open', () => {
  console.log('MongoDB connection is open, proceeding with Student Section account creation...');
  createStudentSectionAccount();
});
