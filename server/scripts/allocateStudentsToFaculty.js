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

const allocateStudentsToFaculty = async () => {
  try {
    console.log('🚀 Allocating students to their respective department faculty...');
    
    // Get collections
    const Student = mongoose.connection.collection('students');
    const User = mongoose.connection.collection('users');
    
    // Get faculty members
    const faculty = await User.find({ role: 'faculty' }).toArray();
    console.log(`📊 Found ${faculty.length} faculty members`);
    
    // Get all students
    const students = await Student.find({}).toArray();
    console.log(`📊 Found ${students.length} students`);
    
    // Create faculty-student allocation mapping
    const allocationData = [];
    
    for (const student of students) {
      // Find faculty for the student's department
      const departmentFaculty = faculty.find(f => f.department === student.branch);
      
      if (departmentFaculty) {
        allocationData.push({
          studentId: student._id,
          studentName: student.name,
          studentRollNo: student.rollNo,
          facultyId: departmentFaculty._id,
          facultyName: departmentFaculty.name,
          facultyEmail: departmentFaculty.email,
          department: student.branch,
          allocatedDate: new Date(),
          isActive: true
        });
      }
    }
    
    // Create or update allocation collection
    const Allocation = mongoose.connection.collection('studentfacultyallocations');
    
    // Clear existing allocations
    await Allocation.deleteMany({});
    
    // Insert new allocations
    if (allocationData.length > 0) {
      await Allocation.insertMany(allocationData);
      console.log(`✅ Allocated ${allocationData.length} students to faculty`);
    }
    
    // Display allocation summary
    console.log('\n📋 Faculty-Student Allocation Summary:');
    console.log('');
    
    const departmentSummary = {};
    
    for (const allocation of allocationData) {
      if (!departmentSummary[allocation.department]) {
        departmentSummary[allocation.department] = {
          faculty: allocation.facultyName,
          facultyEmail: allocation.facultyEmail,
          students: []
        };
      }
      departmentSummary[allocation.department].students.push({
        name: allocation.studentName,
        rollNo: allocation.studentRollNo
      });
    }
    
    for (const [department, data] of Object.entries(departmentSummary)) {
      console.log(`📚 ${department}:`);
      console.log(`   👨‍🏫 Faculty: ${data.faculty} (${data.facultyEmail})`);
      console.log(`   👥 Students: ${data.students.length}`);
      console.log('   📝 Student List:');
      data.students.forEach((student, index) => {
        console.log(`     ${index + 1}. ${student.name} (${student.rollNo})`);
      });
      console.log('');
    }
    
    // Update Student collection with faculty allocation
    console.log('🔄 Updating student records with faculty allocation...');
    
    for (const allocation of allocationData) {
      await Student.updateOne(
        { _id: allocation.studentId },
        { 
          $set: {
            allocatedFacultyId: allocation.facultyId,
            allocatedFacultyName: allocation.facultyName,
            allocatedFacultyEmail: allocation.facultyEmail
          }
        }
      );
    }
    
    console.log('✅ Student records updated with faculty allocation');
    
    // Create progress tracking collection
    const Progress = mongoose.connection.collection('studentprogress');
    
    // Clear existing progress data
    await Progress.deleteMany({});
    
    // Generate initial progress data for each student
    const progressData = [];
    
    for (const student of students) {
      const departmentFaculty = faculty.find(f => f.department === student.branch);
      
      if (departmentFaculty) {
        progressData.push({
          studentId: student._id,
          studentName: student.name,
          studentRollNo: student.rollNo,
          facultyId: departmentFaculty._id,
          facultyName: departmentFaculty.name,
          department: student.branch,
          currentSemester: student.yearOfStudy * 2,
          overallAttendance: student.attendanceRate,
          overallPerformance: student.averageMarks,
          attendanceTrend: generateAttendanceTrend(),
          performanceTrend: generatePerformanceTrend(),
          lastUpdated: new Date(),
          riskLevel: calculateRiskLevel(student.attendanceRate, student.averageMarks),
          recommendations: generateRecommendations(student.attendanceRate, student.averageMarks),
          subjectWiseProgress: generateSubjectWiseProgress(student.branch)
        });
      }
    }
    
    if (progressData.length > 0) {
      await Progress.insertMany(progressData);
      console.log(`✅ Created progress tracking for ${progressData.length} students`);
    }
    
    console.log('\n🎉 Student-Faculty Allocation System Created Successfully!');
    console.log(`📊 Total Allocations: ${allocationData.length}`);
    console.log(`📊 Total Progress Records: ${progressData.length}`);
    console.log(`📊 Departments Covered: ${Object.keys(departmentSummary).length}`);
    
    console.log('\n🌐 Faculty can now view their department students progress!');
    console.log('📱 Faculty Login: http://localhost:3000/login');
    console.log('🔗 Backend API: http://localhost:5000/api');
    
  } catch (error) {
    console.error('❌ Error during allocation:', error);
  } finally {
    await mongoose.connection.close();
    console.log('📚 Database connection closed');
  }
};

// Helper functions for generating progress data
function generateAttendanceTrend() {
  const trend = [];
  for (let i = 0; i < 6; i++) {
    trend.push({
      month: new Date(Date.now() - (5 - i) * 30 * 24 * 60 * 60 * 1000).toLocaleDateString(),
      attendance: 70 + Math.floor(Math.random() * 25)
    });
  }
  return trend;
}

function generatePerformanceTrend() {
  const trend = [];
  for (let i = 0; i < 4; i++) {
    trend.push({
      exam: `Exam ${i + 1}`,
      marks: 50 + Math.floor(Math.random() * 40),
      maxMarks: 100,
      date: new Date(Date.now() - (3 - i) * 30 * 24 * 60 * 60 * 1000).toLocaleDateString()
    });
  }
  return trend;
}

function calculateRiskLevel(attendance, performance) {
  if (attendance < 60 || performance < 40) return 'HIGH';
  if (attendance < 75 || performance < 60) return 'MEDIUM';
  return 'LOW';
}

function generateRecommendations(attendance, performance) {
  const recommendations = [];
  
  if (attendance < 75) {
    recommendations.push('Improve class attendance');
    recommendations.push('Contact faculty for support');
  }
  
  if (performance < 60) {
    recommendations.push('Focus on weak subjects');
    recommendations.push('Join study groups');
    recommendations.push('Seek additional tutoring');
  }
  
  if (attendance >= 75 && performance >= 75) {
    recommendations.push('Excellent performance - keep it up!');
    recommendations.push('Consider advanced courses');
  }
  
  return recommendations;
}

function generateSubjectWiseProgress(department) {
  const subjects = {
    'Computer Science': ['Data Structures', 'Algorithms', 'Database Systems', 'Operating Systems', 'Computer Networks'],
    'Information Technology': ['Web Development', 'Database Management', 'Network Security', 'Cloud Computing', 'DevOps'],
    'Electronics & Communication': ['Digital Electronics', 'Analog Circuits', 'Communication Systems', 'Signal Processing', 'VLSI Design'],
    'Mechanical Engineering': ['Thermodynamics', 'Fluid Mechanics', 'Machine Design', 'Manufacturing Processes', 'Heat Transfer'],
    'Civil Engineering': ['Structural Analysis', 'Concrete Technology', 'Transportation Engineering', 'Geotechnical Engineering', 'Environmental Engineering'],
    'Electrical Engineering': ['Circuit Theory', 'Power Systems', 'Electrical Machines', 'Control Systems', 'Power Electronics']
  };
  
  const departmentSubjects = subjects[department] || subjects['Computer Science'];
  
  return departmentSubjects.map(subject => ({
    subject,
    marks: 50 + Math.floor(Math.random() * 40),
    maxMarks: 100,
    grade: calculateGrade(50 + Math.floor(Math.random() * 40)),
    attendance: 70 + Math.floor(Math.random() * 25),
    lastUpdated: new Date()
  }));
}

function calculateGrade(marks) {
  if (marks >= 90) return 'A+';
  if (marks >= 80) return 'A';
  if (marks >= 70) return 'B+';
  if (marks >= 60) return 'B';
  if (marks >= 50) return 'C';
  if (marks >= 40) return 'D';
  return 'F';
}

// Wait for connection to be ready
mongoose.connection.once('open', () => {
  console.log('MongoDB connection is open, proceeding with student-faculty allocation...');
  allocateStudentsToFaculty();
});
