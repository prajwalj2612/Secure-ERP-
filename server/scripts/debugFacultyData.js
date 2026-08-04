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

const debugFacultyData = async () => {
  try {
    console.log('🔍 Debugging Faculty Data and Department Assignment...');
    
    // Get collections
    const User = mongoose.connection.collection('users');
    const Student = mongoose.connection.collection('students');
    
    // Get all faculty
    const faculty = await User.find({ role: 'faculty' }).toArray();
    console.log(`📊 Found ${faculty.length} faculty members`);
    
    // Check Vikram Singh specifically
    const vikramFaculty = faculty.find(f => f.email === 'vikram.singh@college.edu');
    if (vikramFaculty) {
      console.log('\n🎯 Checking Vikram Singh (Civil Engineering Faculty):');
      console.log(`   Name: ${vikramFaculty.name}`);
      console.log(`   Email: ${vikramFaculty.email}`);
      console.log(`   Department: ${vikramFaculty.department}`);
      console.log(`   Role: ${vikramFaculty.role}`);
      console.log(`   Employee ID: ${vikramFaculty.employeeId}`);
    }
    
    // Get all students
    const students = await Student.find({}).toArray();
    console.log(`\n📊 Found ${students.length} students`);
    
    // Check Arjun Sharma specifically
    const arjunStudent = students.find(s => s.name === 'Arjun Sharma');
    if (arjunStudent) {
      console.log('\n🎯 Checking Arjun Sharma (Computer Science Student):');
      console.log(`   Name: ${arjunStudent.name}`);
      console.log(`   Roll No: ${arjunStudent.rollNo}`);
      console.log(`   Branch: ${arjunStudent.branch}`);
      console.log(`   Class: ${arjunStudent.className}`);
    }
    
    // Test the actual query that faculty routes use
    console.log('\n🔍 Testing Faculty Query Logic:');
    console.log('=' .repeat(50));
    
    for (const fac of faculty) {
      console.log(`\n👨‍🏫 Testing ${fac.name} (${fac.department}):`);
      
      // This is the exact query from the faculty routes
      const facultyStudents = await Student.find({ branch: fac.department })
        .select('studentIdNo name rollNo className division yearOfStudy attendanceRate averageMarks feeStatus')
        .sort({ name: 1 })
        .toArray();
      
      console.log(`   Query: { branch: "${fac.department}" }`);
      console.log(`   Students Found: ${facultyStudents.length}`);
      
      if (fac.email === 'vikram.singh@college.edu') {
        console.log('   📋 Vikram Singh should see these students:');
        facultyStudents.forEach((student, index) => {
          console.log(`     ${index + 1}. ${student.name} (${student.rollNo}) - ${student.branch}`);
        });
        
        // Check if Arjun is incorrectly appearing
        const arjunInResults = facultyStudents.find(s => s.name === 'Arjun Sharma');
        if (arjunInResults) {
          console.log('   ❌ ERROR: Arjun Sharma found in Vikram Singh results!');
          console.log(`      Arjun's branch: ${arjunInResults.branch}`);
          console.log(`      Expected branch: ${fac.department}`);
        } else {
          console.log('   ✅ CORRECT: Arjun Sharma NOT in Vikram Singh results');
        }
      }
    }
    
    // Check if there are any data inconsistencies
    console.log('\n🔍 Data Consistency Check:');
    console.log('=' .repeat(50));
    
    const departmentCounts = {};
    students.forEach(student => {
      if (!departmentCounts[student.branch]) {
        departmentCounts[student.branch] = 0;
      }
      departmentCounts[student.branch]++;
    });
    
    console.log('Student counts by department:');
    for (const [department, count] of Object.entries(departmentCounts)) {
      console.log(`   ${department}: ${count} students`);
    }
    
    console.log('\nFaculty department assignments:');
    faculty.forEach(fac => {
      console.log(`   ${fac.name}: ${fac.department}`);
    });
    
    // Check for any branch/department naming mismatches
    console.log('\n🔍 Checking for Branch/Department Naming Issues:');
    const studentBranches = [...new Set(students.map(s => s.branch))];
    const facultyDepartments = [...new Set(faculty.map(f => f.department))];
    
    console.log('Student branches found:', studentBranches);
    console.log('Faculty departments found:', facultyDepartments);
    
    const mismatched = studentBranches.filter(branch => !facultyDepartments.includes(branch));
    if (mismatched.length > 0) {
      console.log('❌ MISMATCHED BRANCHES:', mismatched);
    } else {
      console.log('✅ All student branches match faculty departments');
    }
    
  } catch (error) {
    console.error('❌ Error during debugging:', error);
  } finally {
    await mongoose.connection.close();
    console.log('📚 Database connection closed');
  }
};

// Wait for connection to be ready
mongoose.connection.once('open', () => {
  console.log('MongoDB connection is open, proceeding with debugging...');
  debugFacultyData();
});
