const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Student = require('../models/Student');
const User = require('../models/User');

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

// Simple student data that works
const students = [
  {
    studentIdNo: 'STU0001',
    name: 'Arjun Sharma',
    rollNo: '21CS001',
    className: 'CS1',
    division: 'A',
    branch: 'Computer Science',
    yearOfStudy: 1,
    attendanceRate: 85,
    averageMarks: 78,
    feeStatus: 'cleared'
  },
  {
    studentIdNo: 'STU0002',
    name: 'Priya Verma',
    rollNo: '21IT002',
    className: 'IT1',
    division: 'B',
    branch: 'Information Technology',
    yearOfStudy: 2,
    attendanceRate: 92,
    averageMarks: 82,
    feeStatus: 'cleared'
  },
  {
    studentIdNo: 'STU0003',
    name: 'Rahul Gupta',
    rollNo: '20EC003',
    className: 'EC2',
    division: 'A',
    branch: 'Electronics & Communication',
    yearOfStudy: 3,
    attendanceRate: 78,
    averageMarks: 75,
    feeStatus: 'pending'
  },
  {
    studentIdNo: 'STU0004',
    name: 'Anjali Kumar',
    rollNo: '21ME004',
    className: 'ME1',
    division: 'C',
    branch: 'Mechanical Engineering',
    yearOfStudy: 1,
    attendanceRate: 88,
    averageMarks: 80,
    feeStatus: 'cleared'
  },
  {
    studentIdNo: 'STU0005',
    name: 'Vikram Singh',
    rollNo: '20CE005',
    className: 'CE2',
    division: 'B',
    branch: 'Civil Engineering',
    yearOfStudy: 2,
    attendanceRate: 90,
    averageMarks: 85,
    feeStatus: 'cleared'
  },
  {
    studentIdNo: 'STU0006',
    name: 'Kavita Yadav',
    rollNo: '21EE006',
    className: 'EE1',
    division: 'A',
    branch: 'Electrical Engineering',
    yearOfStudy: 1,
    attendanceRate: 82,
    averageMarks: 77,
    feeStatus: 'pending'
  },
  {
    studentIdNo: 'STU0007',
    name: 'Rohit Jain',
    rollNo: '20CS007',
    className: 'CS2',
    division: 'C',
    branch: 'Computer Science',
    yearOfStudy: 2,
    attendanceRate: 75,
    averageMarks: 72,
    feeStatus: 'cleared'
  },
  {
    studentIdNo: 'STU0008',
    name: 'Meera Agarwal',
    rollNo: '21IT008',
    className: 'IT1',
    division: 'B',
    branch: 'Information Technology',
    yearOfStudy: 1,
    attendanceRate: 95,
    averageMarks: 88,
    feeStatus: 'cleared'
  },
  {
    studentIdNo: 'STU0009',
    name: 'Amit Patel',
    rollNo: '20EC009',
    className: 'EC2',
    division: 'A',
    branch: 'Electronics & Communication',
    yearOfStudy: 2,
    attendanceRate: 80,
    averageMarks: 79,
    feeStatus: 'pending'
  },
  {
    studentIdNo: 'STU0010',
    name: 'Sneha Reddy',
    rollNo: '21ME010',
    className: 'ME1',
    division: 'C',
    branch: 'Mechanical Engineering',
    yearOfStudy: 1,
    attendanceRate: 87,
    averageMarks: 83,
    feeStatus: 'cleared'
  }
];

const importStudents = async () => {
  try {
    console.log('🚀 Starting working student import...');
    
    // Clear existing student data
    console.log('📋 Clearing existing student data...');
    await Student.deleteMany({});
    await User.deleteMany({ role: 'student' });
    
    let importedStudents = 0;
    let importedUsers = 0;
    
    // Import students and user accounts
    for (const studentData of students) {
      try {
        // Create student record
        const student = new Student(studentData);
        await student.save();
        importedStudents++;
        
        // Create user credentials
        const email = `${studentData.name.toLowerCase().replace(' ', '')}${studentData.studentIdNo}@college.edu`;
        const userData = {
          name: studentData.name,
          email,
          password: bcrypt.hashSync('Student123!', 10),
          role: 'student',
          department: studentData.branch
        };
        
        const user = new User(userData);
        await user.save();
        importedUsers++;
        
        console.log(`✅ Imported: ${studentData.name} (${studentData.studentIdNo})`);
        
      } catch (error) {
        console.error(`❌ Error importing student ${studentData.name}:`, error.message);
      }
    }
    
    console.log('\n🎉 Student import completed successfully!');
    console.log(`📊 Import Summary:`);
    console.log(`   - Students: ${importedStudents}`);
    console.log(`   - User Accounts: ${importedUsers}`);
    console.log(`\n🔑 Default Password for all students: Student123!`);
    console.log(`\n📱 All Student Login Credentials:`);
    
    students.forEach((student, index) => {
      const email = `${student.name.toLowerCase().replace(' ', '')}${student.studentIdNo}@college.edu`;
      console.log(`   ${index + 1}. Email: ${email}`);
      console.log(`      Password: Student123!`);
      console.log(`      Name: ${student.name}`);
      console.log(`      Branch: ${student.branch}`);
      console.log(`      Year: ${student.yearOfStudy}`);
      console.log('');
    });
    
    console.log('\n🌐 You can now login with any of these student accounts!');
    console.log('📱 Frontend URL: http://localhost:3000/login');
    console.log('🔗 Backend API: http://localhost:5000/api');
    
  } catch (error) {
    console.error('❌ Error during import:', error);
  } finally {
    await mongoose.connection.close();
    console.log('📚 Database connection closed');
  }
};

// Run the import
importStudents();
