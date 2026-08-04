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

const dropIndexAndCreateStudents = async () => {
  try {
    console.log('🔧 Dropping problematic index and creating students...');
    
    // Get collections
    const Student = mongoose.connection.collection('students');
    const User = mongoose.connection.collection('users');
    
    // Drop all indexes on students collection
    console.log('📋 Dropping all indexes on students collection...');
    try {
      await Student.dropIndexes();
      console.log('✅ All indexes dropped successfully');
    } catch (error) {
      console.log('ℹ️ No indexes to drop or error dropping indexes:', error.message);
    }
    
    // Clear existing data
    console.log('📋 Clearing existing data...');
    await Student.deleteMany({});
    await User.deleteMany({ role: 'student' });
    
    // Recreate only necessary indexes
    console.log('📋 Recreating essential indexes...');
    await Student.createIndex({ studentIdNo: 1 }, { unique: true });
    await Student.createIndex({ rollNo: 1 }, { unique: true });
    console.log('✅ Essential indexes recreated');
    
    // Student data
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
    
    console.log('📊 Inserting student records...');
    await Student.insertMany(students);
    console.log(`✅ Inserted ${students.length} student records`);
    
    console.log('👤 Creating user accounts...');
    const users = [];
    
    for (const student of students) {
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
    console.log(`✅ Created ${users.length} user accounts`);
    
    // Verify creation
    const studentCount = await Student.countDocuments();
    const userCount = await User.countDocuments({ role: 'student' });
    
    console.log('\n🎉 All student accounts created successfully!');
    console.log(`📊 Verification: ${studentCount} students, ${userCount} user accounts`);
    
    console.log('\n📱 All Student Login Credentials:');
    console.log('   Password for all accounts: Student123!');
    console.log('');
    
    students.forEach((student, index) => {
      const email = `${student.name.toLowerCase().replace(' ', '')}${student.studentIdNo}@college.edu`;
      console.log(`   ${index + 1}. Email: ${email}`);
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
  console.log('MongoDB connection is open, proceeding with index fix and student creation...');
  dropIndexAndCreateStudents();
});
