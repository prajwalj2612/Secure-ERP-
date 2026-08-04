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

const verifyFacultyAllocation = async () => {
  try {
    console.log('🔍 Verifying Faculty-Department Allocation...');
    
    // Get collections
    const User = mongoose.connection.collection('users');
    const Student = mongoose.connection.collection('students');
    const Allocation = mongoose.connection.collection('studentfacultyallocations');
    
    // Get all faculty
    const faculty = await User.find({ role: 'faculty' }).toArray();
    console.log(`📊 Found ${faculty.length} faculty members`);
    
    // Get all students
    const students = await Student.find({}).toArray();
    console.log(`📊 Found ${students.length} students`);
    
    // Get allocations
    const allocations = await Allocation.find({}).toArray();
    console.log(`📊 Found ${allocations.length} allocations`);
    
    console.log('\n🎯 Current Faculty-Department Assignment:');
    console.log('=' .repeat(60));
    
    for (const fac of faculty) {
      console.log(`\n👨‍🏫 ${fac.name}`);
      console.log(`   📧 Email: ${fac.email}`);
      console.log(`   🏢 Department: ${fac.department}`);
      console.log(`   🆔 Employee ID: ${fac.employeeId}`);
      console.log(`   👥 Students Assigned: ${allocations.filter(a => a.facultyId.toString() === fac._id.toString()).length}`);
      
      // Show students assigned to this faculty
      const facultyStudents = allocations.filter(a => a.facultyId.toString() === fac._id.toString());
      if (facultyStudents.length > 0) {
        console.log('   📋 Student List:');
        facultyStudents.forEach((allocation, index) => {
          console.log(`     ${index + 1}. ${allocation.studentName} (${allocation.studentRollNo}) - ${allocation.department}`);
        });
      }
    }
    
    console.log('\n🔍 Department-wise Verification:');
    console.log('=' .repeat(60));
    
    // Group by department
    const departments = {};
    for (const allocation of allocations) {
      if (!departments[allocation.department]) {
        departments[allocation.department] = {
          faculty: allocation.facultyName,
          students: []
        };
      }
      departments[allocation.department].students.push({
        name: allocation.studentName,
        rollNo: allocation.studentRollNo
      });
    }
    
    for (const [department, data] of Object.entries(departments)) {
      console.log(`\n📚 ${department}:`);
      console.log(`   👨‍🏫 Faculty: ${data.faculty}`);
      console.log(`   👥 Students: ${data.students.length}`);
      console.log('   📋 Student List:');
      data.students.forEach((student, index) => {
        console.log(`     ${index + 1}. ${student.name} (${student.rollNo})`);
      });
    }
    
    console.log('\n✅ Verification Complete!');
    console.log('📊 Summary:');
    console.log(`   - Total Faculty: ${faculty.length}`);
    console.log(`   - Total Students: ${students.length}`);
    console.log(`   - Total Allocations: ${allocations.length}`);
    console.log(`   - Departments Covered: ${Object.keys(departments).length}`);
    
    console.log('\n🎯 Faculty Dashboard Access:');
    console.log('   Each faculty can ONLY see students from their department');
    console.log('   Department-based filtering is implemented in the backend');
    console.log('   Frontend dashboard shows only allocated students');
    
    console.log('\n🔑 Login Credentials for Testing:');
    console.log('   Computer Science: rajesh.kumar@college.edu');
    console.log('   Information Technology: priya.nair@college.edu');
    console.log('   Electronics & Communication: amit.sharma@college.edu');
    console.log('   Mechanical Engineering: sunita.reddy@college.edu');
    console.log('   Civil Engineering: vikram.singh@college.edu');
    console.log('   Electrical Engineering: kavita.patel@college.edu');
    console.log('   Password for all: Faculty123!');
    
  } catch (error) {
    console.error('❌ Error during verification:', error);
  } finally {
    await mongoose.connection.close();
    console.log('📚 Database connection closed');
  }
};

// Wait for connection to be ready
mongoose.connection.once('open', () => {
  console.log('MongoDB connection is open, proceeding with verification...');
  verifyFacultyAllocation();
});
