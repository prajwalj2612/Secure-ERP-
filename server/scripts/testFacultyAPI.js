const mongoose = require('mongoose');
const Student = require('../models/Student');

// Connect to MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/secure_erp', {
  serverSelectionTimeoutMS: 30000,
}).then(() => {
  console.log('✅ Connected to MongoDB');
}).catch((error) => {
  console.error('❌ MongoDB connection error:', error);
  process.exit(1);
});

const testFacultyAPI = async () => {
  try {
    console.log('🔍 Testing Faculty API Endpoints...');
    
    // Get collections
    const User = mongoose.connection.collection('users');
    
    // Get Dr. Rajesh Kumar
    const rajeshFaculty = await User.findOne({ email: 'rajesh.kumar@college.edu' });
    
    if (!rajeshFaculty) {
      console.log('❌ Dr. Rajesh Kumar not found');
      return;
    }
    
    console.log('\n🎯 Testing Dr. Rajesh Kumar (Computer Science Faculty):');
    console.log(`   Name: ${rajeshFaculty.name}`);
    console.log(`   Email: ${rajeshFaculty.email}`);
    console.log(`   Department: ${rajeshFaculty.department}`);
    console.log(`   Role: ${rajeshFaculty.role}`);
    
    // Test the exact API query that should be used
    console.log('\n🔍 Testing API Query: { branch: "Computer Science" }');
    
    const csStudents = await Student.find({ branch: 'Computer Science' })
      .select('studentIdNo name rollNo className division yearOfStudy attendanceRate averageMarks feeStatus branch')
      .sort({ name: 1 });
    
    console.log(`\n📊 Results: Found ${csStudents.length} Computer Science students`);
    csStudents.forEach((student, index) => {
      console.log(`   ${index + 1}. ${student.name} (${student.rollNo}) - ${student.branch}`);
    });
    
    // Check if any non-CS students are being returned
    const nonCSStudents = csStudents.filter(s => s.branch !== 'Computer Science');
    if (nonCSStudents.length > 0) {
      console.log('\n❌ ERROR: Non-Computer Science students found in results:');
      nonCSStudents.forEach(student => {
        console.log(`   - ${student.name} (${student.rollNo}) - ${student.branch}`);
      });
    } else {
      console.log('\n✅ CORRECT: Only Computer Science students returned');
    }
    
    // Test all departments to ensure data consistency
    console.log('\n🔍 Testing All Department Queries:');
    console.log('=' .repeat(50));
    
    const departments = [
      'Computer Science',
      'Information Technology', 
      'Electronics & Communication',
      'Mechanical Engineering',
      'Civil Engineering',
      'Electrical Engineering'
    ];
    
    for (const dept of departments) {
      const deptStudents = await Student.find({ branch: dept })
        .select('name rollNo branch')
        .sort({ name: 1 });
      
      console.log(`\n📚 ${dept}: ${deptStudents.length} students`);
      deptStudents.forEach((student, index) => {
        if (index < 3) { // Show first 3 students
          console.log(`   ${index + 1}. ${student.name} (${student.rollNo})`);
        }
      });
      if (deptStudents.length > 3) {
        console.log(`   ... and ${deptStudents.length - 3} more`);
      }
    }
    
    // Check for any data inconsistencies
    console.log('\n🔍 Data Consistency Check:');
    console.log('=' .repeat(50));
    
    const allStudents = await Student.find({});
    const branchCounts = {};
    
    allStudents.forEach(student => {
      if (!branchCounts[student.branch]) {
        branchCounts[student.branch] = 0;
      }
      branchCounts[student.branch]++;
    });
    
    console.log('Student counts by branch:');
    for (const [branch, count] of Object.entries(branchCounts)) {
      console.log(`   ${branch}: ${count} students`);
    }
    
    // Verify total
    const totalStudents = Object.values(branchCounts).reduce((sum, count) => sum + count, 0);
    console.log(`\nTotal students: ${totalStudents}`);
    
    if (totalStudents !== 30) {
      console.log('❌ WARNING: Expected 30 students, found ' + totalStudents);
    } else {
      console.log('✅ Student count matches expected (30)');
    }
    
  } catch (error) {
    console.error('❌ Error during API testing:', error);
  } finally {
    await mongoose.connection.close();
    console.log('📚 Database connection closed');
  }
};

// Wait for connection to be ready
mongoose.connection.once('open', () => {
  console.log('MongoDB connection is open, proceeding with API testing...');
  testFacultyAPI();
});
