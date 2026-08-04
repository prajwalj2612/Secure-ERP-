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

const addMoreStudents = async () => {
  try {
    console.log('🚀 Adding 20 more students to the system...');
    
    // Get collections
    const Student = mongoose.connection.collection('students');
    const User = mongoose.connection.collection('users');
    
    // Get current student count to generate unique IDs
    const currentStudents = await Student.find({}).toArray();
    const currentCount = currentStudents.length;
    console.log(`📊 Current student count: ${currentCount}`);
    
    // Additional student data (20 more students)
    const additionalStudents = [
      {
        studentIdNo: 'STU0011',
        name: 'Amit Kumar',
        rollNo: '21CS011',
        className: 'CS1',
        division: 'A',
        branch: 'Computer Science',
        yearOfStudy: 1,
        attendanceRate: 89,
        averageMarks: 81,
        feeStatus: 'cleared'
      },
      {
        studentIdNo: 'STU0012',
        name: 'Sneha Patel',
        rollNo: '20IT012',
        className: 'IT2',
        division: 'B',
        branch: 'Information Technology',
        yearOfStudy: 2,
        attendanceRate: 94,
        averageMarks: 86,
        feeStatus: 'cleared'
      },
      {
        studentIdNo: 'STU0013',
        name: 'Rohit Singh',
        rollNo: '21EC013',
        className: 'EC1',
        division: 'C',
        branch: 'Electronics & Communication',
        yearOfStudy: 1,
        attendanceRate: 76,
        averageMarks: 73,
        feeStatus: 'pending'
      },
      {
        studentIdNo: 'STU0014',
        name: 'Anjali Reddy',
        rollNo: '20ME014',
        className: 'ME2',
        division: 'A',
        branch: 'Mechanical Engineering',
        yearOfStudy: 2,
        attendanceRate: 91,
        averageMarks: 84,
        feeStatus: 'cleared'
      },
      {
        studentIdNo: 'STU0015',
        name: 'Vikram Yadav',
        rollNo: '21CE015',
        className: 'CE1',
        division: 'B',
        branch: 'Civil Engineering',
        yearOfStudy: 1,
        attendanceRate: 83,
        averageMarks: 79,
        feeStatus: 'cleared'
      },
      {
        studentIdNo: 'STU0016',
        name: 'Kavita Jain',
        rollNo: '20EE016',
        className: 'EE2',
        division: 'C',
        branch: 'Electrical Engineering',
        yearOfStudy: 2,
        attendanceRate: 88,
        averageMarks: 82,
        feeStatus: 'pending'
      },
      {
        studentIdNo: 'STU0017',
        name: 'Rohit Agarwal',
        rollNo: '21CS017',
        className: 'CS1',
        division: 'A',
        branch: 'Computer Science',
        yearOfStudy: 1,
        attendanceRate: 77,
        averageMarks: 74,
        feeStatus: 'cleared'
      },
      {
        studentIdNo: 'STU0018',
        name: 'Meera Sharma',
        rollNo: '20IT018',
        className: 'IT2',
        division: 'B',
        branch: 'Information Technology',
        yearOfStudy: 2,
        attendanceRate: 96,
        averageMarks: 90,
        feeStatus: 'cleared'
      },
      {
        studentIdNo: 'STU0019',
        name: 'Amit Verma',
        rollNo: '21EC019',
        className: 'EC1',
        division: 'C',
        branch: 'Electronics & Communication',
        yearOfStudy: 1,
        attendanceRate: 81,
        averageMarks: 77,
        feeStatus: 'pending'
      },
      {
        studentIdNo: 'STU0020',
        name: 'Sneha Gupta',
        rollNo: '20ME020',
        className: 'ME2',
        division: 'A',
        branch: 'Mechanical Engineering',
        yearOfStudy: 2,
        attendanceRate: 85,
        averageMarks: 80,
        feeStatus: 'cleared'
      },
      {
        studentIdNo: 'STU0021',
        name: 'Rohit Kumar',
        rollNo: '21CE021',
        className: 'CE1',
        division: 'B',
        branch: 'Civil Engineering',
        yearOfStudy: 1,
        attendanceRate: 92,
        averageMarks: 87,
        feeStatus: 'cleared'
      },
      {
        studentIdNo: 'STU0022',
        name: 'Anjali Singh',
        rollNo: '20EE022',
        className: 'EE2',
        division: 'C',
        branch: 'Electrical Engineering',
        yearOfStudy: 2,
        attendanceRate: 79,
        averageMarks: 75,
        feeStatus: 'pending'
      },
      {
        studentIdNo: 'STU0023',
        name: 'Vikram Patel',
        rollNo: '21CS023',
        className: 'CS1',
        division: 'A',
        branch: 'Computer Science',
        yearOfStudy: 1,
        attendanceRate: 84,
        averageMarks: 78,
        feeStatus: 'cleared'
      },
      {
        studentIdNo: 'STU0024',
        name: 'Kavita Reddy',
        rollNo: '20IT024',
        className: 'IT2',
        division: 'B',
        branch: 'Information Technology',
        yearOfStudy: 2,
        attendanceRate: 90,
        averageMarks: 83,
        feeStatus: 'cleared'
      },
      {
        studentIdNo: 'STU0025',
        name: 'Rohit Yadav',
        rollNo: '21EC025',
        className: 'EC1',
        division: 'C',
        branch: 'Electronics & Communication',
        yearOfStudy: 1,
        attendanceRate: 78,
        averageMarks: 76,
        feeStatus: 'pending'
      },
      {
        studentIdNo: 'STU0026',
        name: 'Anjali Jain',
        rollNo: '20ME026',
        className: 'ME2',
        division: 'A',
        branch: 'Mechanical Engineering',
        yearOfStudy: 2,
        attendanceRate: 87,
        averageMarks: 82,
        feeStatus: 'cleared'
      },
      {
        studentIdNo: 'STU0027',
        name: 'Vikram Agarwal',
        rollNo: '21CE027',
        className: 'CE1',
        division: 'B',
        branch: 'Civil Engineering',
        yearOfStudy: 1,
        attendanceRate: 82,
        averageMarks: 79,
        feeStatus: 'cleared'
      },
      {
        studentIdNo: 'STU0028',
        name: 'Kavita Sharma',
        rollNo: '20EE028',
        className: 'EE2',
        division: 'C',
        branch: 'Electrical Engineering',
        yearOfStudy: 2,
        attendanceRate: 93,
        averageMarks: 85,
        feeStatus: 'pending'
      },
      {
        studentIdNo: 'STU0029',
        name: 'Rohit Verma',
        rollNo: '21CS029',
        className: 'CS1',
        division: 'A',
        branch: 'Computer Science',
        yearOfStudy: 1,
        attendanceRate: 80,
        averageMarks: 77,
        feeStatus: 'cleared'
      },
      {
        studentIdNo: 'STU0030',
        name: 'Anjali Gupta',
        rollNo: '20IT030',
        className: 'IT2',
        division: 'B',
        branch: 'Information Technology',
        yearOfStudy: 2,
        attendanceRate: 86,
        averageMarks: 81,
        feeStatus: 'cleared'
      }
    ];
    
    console.log('📊 Inserting additional student records...');
    await Student.insertMany(additionalStudents);
    console.log(`✅ Inserted ${additionalStudents.length} additional student records`);
    
    console.log('👤 Creating user accounts for additional students...');
    const users = [];
    
    for (const student of additionalStudents) {
      const email = `${student.name.toLowerCase().replace(' ', '')}${student.studentIdNo}@college.edu`;
      users.push({
        name: student.name,
        email,
        password: bcrypt.hashSync('Student123!', 10),
        role: 'student',
        department: student.branch
      });
    }
    
    await User.insertMany(users);
    console.log(`✅ Created ${users.length} additional user accounts`);
    
    // Verify total count
    const totalStudentCount = await Student.countDocuments();
    const totalUserCount = await User.countDocuments({ role: 'student' });
    
    console.log('\n🎉 Additional student accounts created successfully!');
    console.log(`📊 Total students in system: ${totalStudentCount}`);
    console.log(`📊 Total user accounts: ${totalUserCount}`);
    
    console.log('\n📱 New Student Login Credentials (11-30):');
    console.log('   Password for all accounts: Student123!');
    console.log('');
    
    additionalStudents.forEach((student, index) => {
      const email = `${student.name.toLowerCase().replace(' ', '')}${student.studentIdNo}@college.edu`;
      console.log(`   ${index + 11}. Email: ${email}`);
      console.log(`      Name: ${student.name}`);
      console.log(`      Branch: ${student.branch}`);
      console.log(`      Year: ${student.yearOfStudy}`);
      console.log('');
    });
    
    console.log('\n🌐 All student accounts are now ready for testing!');
    console.log('📱 Login URL: http://localhost:3000/login');
    console.log('🔗 Backend API: http://localhost:5000/api');
    
  } catch (error) {
    console.error('❌ Error during creation:', error);
  } finally {
    await mongoose.connection.close();
    console.log('📚 Database connection closed');
  }
};

// Wait for connection to be ready
mongoose.connection.once('open', () => {
  console.log('MongoDB connection is open, proceeding with additional student creation...');
  addMoreStudents();
});
