const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Student = require('../models/Student');
const User = require('../models/User');

// Connect to MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/secure_erp', {
  serverSelectionTimeoutMS: 30000,
}).then(() => {
  console.log('✅ Connected to MongoDB');
}).catch((error) => {
  console.error('❌ MongoDB connection error:', error);
  process.exit(1);
});

// Complete student data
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
  },
  {
    studentIdNo: 'STU0011',
    name: 'Karthik Nair',
    rollNo: '20CS011',
    className: 'CS2',
    division: 'A',
    branch: 'Computer Science',
    yearOfStudy: 2,
    attendanceRate: 91,
    averageMarks: 86,
    feeStatus: 'cleared'
  },
  {
    studentIdNo: 'STU0012',
    name: 'Divya Krishnan',
    rollNo: '21IT012',
    className: 'IT1',
    division: 'B',
    branch: 'Information Technology',
    yearOfStudy: 1,
    attendanceRate: 89,
    averageMarks: 84,
    feeStatus: 'cleared'
  },
  {
    studentIdNo: 'STU0013',
    name: 'Suresh Kumar',
    rollNo: '20EC013',
    className: 'EC2',
    division: 'C',
    branch: 'Electronics & Communication',
    yearOfStudy: 3,
    attendanceRate: 76,
    averageMarks: 71,
    feeStatus: 'pending'
  },
  {
    studentIdNo: 'STU0014',
    name: 'Lakshmi Devi',
    rollNo: '21ME014',
    className: 'ME1',
    division: 'A',
    branch: 'Mechanical Engineering',
    yearOfStudy: 1,
    attendanceRate: 93,
    averageMarks: 89,
    feeStatus: 'cleared'
  },
  {
    studentIdNo: 'STU0015',
    name: 'Mohan Das',
    rollNo: '20CE015',
    className: 'CE2',
    division: 'B',
    branch: 'Civil Engineering',
    yearOfStudy: 2,
    attendanceRate: 85,
    averageMarks: 81,
    feeStatus: 'cleared'
  },
  {
    studentIdNo: 'STU0016',
    name: 'Priyanka Singh',
    rollNo: '21EE016',
    className: 'EE1',
    division: 'C',
    branch: 'Electrical Engineering',
    yearOfStudy: 1,
    attendanceRate: 88,
    averageMarks: 85,
    feeStatus: 'cleared'
  },
  {
    studentIdNo: 'STU0017',
    name: 'Arun Kumar',
    rollNo: '20CS017',
    className: 'CS2',
    division: 'A',
    branch: 'Computer Science',
    yearOfStudy: 2,
    attendanceRate: 79,
    averageMarks: 76,
    feeStatus: 'pending'
  },
  {
    studentIdNo: 'STU0018',
    name: 'Swati Sharma',
    rollNo: '21IT018',
    className: 'IT1',
    division: 'B',
    branch: 'Information Technology',
    yearOfStudy: 1,
    attendanceRate: 94,
    averageMarks: 90,
    feeStatus: 'cleared'
  },
  {
    studentIdNo: 'STU0019',
    name: 'Deepak Verma',
    rollNo: '20EC019',
    className: 'EC2',
    division: 'C',
    branch: 'Electronics & Communication',
    yearOfStudy: 3,
    attendanceRate: 82,
    averageMarks: 78,
    feeStatus: 'cleared'
  },
  {
    studentIdNo: 'STU0020',
    name: 'Neha Gupta',
    rollNo: '21ME020',
    className: 'ME1',
    division: 'A',
    branch: 'Mechanical Engineering',
    yearOfStudy: 1,
    attendanceRate: 90,
    averageMarks: 87,
    feeStatus: 'cleared'
  },
  {
    studentIdNo: 'STU0021',
    name: 'Rajesh Patel',
    rollNo: '20CE021',
    className: 'CE2',
    division: 'B',
    branch: 'Civil Engineering',
    yearOfStudy: 2,
    attendanceRate: 86,
    averageMarks: 82,
    feeStatus: 'pending'
  },
  {
    studentIdNo: 'STU0022',
    name: 'Anita Desai',
    rollNo: '21EE022',
    className: 'EE1',
    division: 'C',
    branch: 'Electrical Engineering',
    yearOfStudy: 1,
    attendanceRate: 91,
    averageMarks: 88,
    feeStatus: 'cleared'
  },
  {
    studentIdNo: 'STU0023',
    name: 'Vikram Joshi',
    rollNo: '20CS023',
    className: 'CS2',
    division: 'A',
    branch: 'Computer Science',
    yearOfStudy: 2,
    attendanceRate: 77,
    averageMarks: 73,
    feeStatus: 'pending'
  },
  {
    studentIdNo: 'STU0024',
    name: 'Pooja Mehta',
    rollNo: '21IT024',
    className: 'IT1',
    division: 'B',
    branch: 'Information Technology',
    yearOfStudy: 1,
    attendanceRate: 96,
    averageMarks: 92,
    feeStatus: 'cleared'
  },
  {
    studentIdNo: 'STU0025',
    name: 'Sandeep Reddy',
    rollNo: '20EC025',
    className: 'EC2',
    division: 'C',
    branch: 'Electronics & Communication',
    yearOfStudy: 3,
    attendanceRate: 84,
    averageMarks: 80,
    feeStatus: 'cleared'
  },
  {
    studentIdNo: 'STU0026',
    name: 'Kiran Bhat',
    rollNo: '21ME026',
    className: 'ME1',
    division: 'A',
    branch: 'Mechanical Engineering',
    yearOfStudy: 1,
    attendanceRate: 89,
    averageMarks: 85,
    feeStatus: 'cleared'
  },
  {
    studentIdNo: 'STU0027',
    name: 'Manoj Kumar',
    rollNo: '20CE027',
    className: 'CE2',
    division: 'B',
    branch: 'Civil Engineering',
    yearOfStudy: 2,
    attendanceRate: 83,
    averageMarks: 79,
    feeStatus: 'pending'
  },
  {
    studentIdNo: 'STU0028',
    name: 'Rashmi Iyer',
    rollNo: '21EE028',
    className: 'EE1',
    division: 'C',
    branch: 'Electrical Engineering',
    yearOfStudy: 1,
    attendanceRate: 92,
    averageMarks: 87,
    feeStatus: 'cleared'
  },
  {
    studentIdNo: 'STU0029',
    name: 'Sunil Sharma',
    rollNo: '20CS029',
    className: 'CS2',
    division: 'A',
    branch: 'Computer Science',
    yearOfStudy: 2,
    attendanceRate: 78,
    averageMarks: 74,
    feeStatus: 'pending'
  },
  {
    studentIdNo: 'STU0030',
    name: 'Meena Devi',
    rollNo: '21IT030',
    className: 'IT1',
    division: 'B',
    branch: 'Information Technology',
    yearOfStudy: 1,
    attendanceRate: 95,
    averageMarks: 91,
    feeStatus: 'cleared'
  }
];

const createAllStudentAccounts = async () => {
  try {
    console.log('🚀 Creating all student accounts...');
    
    // Clear existing data
    console.log('📋 Clearing existing student data...');
    await Student.deleteMany({});
    await User.deleteMany({ role: 'student' });
    
    let importedStudents = 0;
    let importedUsers = 0;
    
    // Import all students and user accounts
    for (const studentData of students) {
      try {
        // Create student record
        const student = new Student(studentData);
        await student.save();
        importedStudents++;
        
        // Create user credentials with consistent email format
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
        
        console.log(`✅ Created: ${studentData.name} (${studentData.studentIdNo}) - ${email}`);
        
      } catch (error) {
        console.error(`❌ Error importing student ${studentData.name}:`, error.message);
      }
    }
    
    console.log('\n🎉 All student accounts created successfully!');
    console.log(`📊 Import Summary:`);
    console.log(`   - Students: ${importedStudents}`);
    console.log(`   - User Accounts: ${importedUsers}`);
    
    // Verify all accounts were created
    const allStudentUsers = await User.find({ role: 'student' });
    const allStudentRecords = await Student.find({});
    
    console.log(`\n✅ Verification:`);
    console.log(`   - User accounts in database: ${allStudentUsers.length}`);
    console.log(`   - Student records in database: ${allStudentRecords.length}`);
    
    console.log(`\n📱 All Student Login Credentials:`);
    console.log(`   Password for all accounts: Student123!`);
    console.log('');
    
    allStudentUsers.forEach((user, index) => {
      console.log(`   ${index + 1}. Email: ${user.email}`);
      console.log(`      Name: ${user.name}`);
      console.log(`      Role: ${user.role}`);
      console.log(`      Department: ${user.department}`);
      console.log('');
    });
    
    console.log('\n🌐 Ready for testing!');
    console.log('📱 Frontend: http://localhost:3000/login');
    console.log('🔗 Backend: http://localhost:5000/api');
    
  } catch (error) {
    console.error('❌ Error during import:', error);
  } finally {
    await mongoose.connection.close();
    console.log('📚 Database connection closed');
  }
};

// Run the import
createAllStudentAccounts();
