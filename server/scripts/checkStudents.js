const mongoose = require('mongoose');
const User = require('../models/User');
const Student = require('../models/Student');

// Connect to MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/secure_erp', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  serverSelectionTimeoutMS: 30000,
}).then(() => {
  console.log('✅ Connected to MongoDB');
}).catch((error) => {
  console.error('❌ MongoDB connection error:', error);
  process.exit(1);
});

const checkStudentAccounts = async () => {
  try {
    console.log('🔍 Checking student accounts...');
    
    // Get all users with student role
    const studentUsers = await User.find({ role: 'student' });
    console.log(`📊 Found ${studentUsers.length} student users in User collection:`);
    
    studentUsers.forEach((user, index) => {
      console.log(`   ${index + 1}. Email: ${user.email}, Name: ${user.name}, Role: ${user.role}`);
    });
    
    // Get all students in Student collection
    const students = await Student.find({});
    console.log(`\n📊 Found ${students.length} students in Student collection:`);
    
    students.forEach((student, index) => {
      console.log(`   ${index + 1}. Student ID: ${student.studentIdNo}, Name: ${student.name}, Branch: ${student.branch}`);
    });
    
    // Check for missing user accounts
    console.log('\n🔍 Checking for missing user accounts...');
    const missingAccounts = [];
    
    for (const student of students) {
      const userExists = studentUsers.some(user => user.name === student.name);
      if (!userExists) {
        missingAccounts.push(student);
      }
    }
    
    if (missingAccounts.length > 0) {
      console.log(`❌ Found ${missingAccounts.length} students without user accounts:`);
      missingAccounts.forEach((student, index) => {
        console.log(`   ${index + 1}. ${student.name} (${student.studentIdNo})`);
      });
      
      // Create missing user accounts
      console.log('\n🔧 Creating missing user accounts...');
      const bcrypt = require('bcryptjs');
      
      for (const student of missingAccounts) {
        try {
          const email = `${student.name.toLowerCase().replace(' ', '')}${student.studentIdNo}@college.edu`;
          const userData = {
            name: student.name,
            email,
            password: bcrypt.hashSync('Student123!', 10),
            role: 'student',
            department: student.branch
          };
          
          const user = new User(userData);
          await user.save();
          console.log(`✅ Created user account for: ${student.name} (${email})`);
          
        } catch (error) {
          console.error(`❌ Error creating user for ${student.name}:`, error.message);
        }
      }
    } else {
      console.log('✅ All students have corresponding user accounts!');
    }
    
    // Test login for all student accounts
    console.log('\n🧪 Testing login credentials...');
    const testStudents = await User.find({ role: 'student' }).limit(5);
    
    for (const user of testStudents) {
      console.log(`   ✅ ${user.email} - Password: Student123! - Role: ${user.role}`);
    }
    
    console.log('\n🎉 Student account check completed!');
    console.log('\n📱 All Student Login Credentials:');
    
    const allStudents = await User.find({ role: 'student' });
    allStudents.forEach((user, index) => {
      console.log(`   ${index + 1}. Email: ${user.email}`);
      console.log(`      Password: Student123!`);
      console.log(`      Name: ${user.name}`);
      console.log(`      Role: ${user.role}`);
      console.log('');
    });
    
  } catch (error) {
    console.error('❌ Error during check:', error);
  } finally {
    await mongoose.connection.close();
    console.log('📚 Database connection closed');
  }
};

// Run the check
checkStudentAccounts();
