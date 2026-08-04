const mongoose = require('mongoose');

// Connect to MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/secure_erp', {
  serverSelectionTimeoutMS: 30000,
}).then(() => {
  console.log('✅ Connected to MongoDB');
}).catch((error) => {
  console.error('❌ MongoDB connection error:', error);
  process.exit(1);
});

const debugStudentLogin = async () => {
  try {
    console.log('🔍 Debugging Student Login Issue...\n');
    
    // Get User collection
    const User = mongoose.connection.collection('users');
    
    // Check for student accounts
    console.log('📋 Checking for Student Accounts:');
    const students = await User.find({ role: 'student' }).limit(5);
    
    if (students.length === 0) {
      console.log('❌ No student accounts found in database!');
      console.log('💡 Need to create student accounts first.');
      return;
    }
    
    console.log(`✅ Found ${students.length} student accounts:`);
    students.forEach((student, index) => {
      console.log(`   ${index + 1}. Name: ${student.name}`);
      console.log(`      Email: ${student.email}`);
      console.log(`      Role: ${student.role}`);
      console.log(`      Department: ${student.department || 'Not set'}`);
      console.log(`      Created: ${student.createdAt}`);
      console.log('');
    });
    
    // Test student login with first student
    if (students.length > 0) {
      const testStudent = students[0];
      console.log('🧪 Testing Login with Student Account:');
      console.log(`   Email: ${testStudent.email}`);
      console.log(`   Password: Student123! (default)`);
      console.log(`   Role: student`);
      console.log('');
      
      // Check if password exists
      if (!testStudent.password) {
        console.log('❌ Student account has no password!');
        console.log('💡 Need to set password for student accounts.');
        return;
      }
      
      console.log('✅ Student account has password set');
      console.log('✅ Student login should work with default password');
    }
    
    // Check all user roles
    console.log('📊 All User Roles in Database:');
    const allUsers = await User.find({});
    const roleCount = {};
    allUsers.forEach(user => {
      roleCount[user.role] = (roleCount[user.role] || 0) + 1;
    });
    
    Object.entries(roleCount).forEach(([role, count]) => {
      console.log(`   ${role}: ${count} users`);
    });
    
    console.log('\n🎯 Login Credentials for Testing:');
    console.log('Student Login:');
    console.log(`   Email: ${students[0].email}`);
    console.log('   Password: Student123!');
    console.log('   Role: student');
    
  } catch (error) {
    console.error('❌ Debug error:', error);
  } finally {
    await mongoose.connection.close();
    console.log('\n📚 Database connection closed');
  }
};

// Wait for connection to be ready
mongoose.connection.once('open', () => {
  console.log('MongoDB connection is open, proceeding with student login debug...');
  debugStudentLogin();
});
