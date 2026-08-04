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

const createWorkingStudents = async () => {
  try {
    console.log('🚀 Creating working student accounts...');
    
    // Direct database operations
    const db = mongoose.connection.db;
    
    // Clear existing data
    console.log('📋 Clearing existing data...');
    await db.collection('students').deleteMany({});
    await db.collection('users').deleteMany({ role: 'student' });
    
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
      }
    ];
    
    console.log('📊 Inserting student records...');
    await db.collection('students').insertMany(students);
    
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
    
    await db.collection('users').insertMany(users);
    
    console.log('\n🎉 All student accounts created successfully!');
    console.log(`📊 Created ${students.length} students and ${users.length} user accounts`);
    
    // Verify creation
    const studentCount = await db.collection('students').countDocuments();
    const userCount = await db.collection('users').countDocuments({ role: 'student' });
    
    console.log(`✅ Verification: ${studentCount} students, ${userCount} user accounts`);
    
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
    
  } catch (error) {
    console.error('❌ Error during creation:', error);
  } finally {
    await mongoose.connection.close();
    console.log('📚 Database connection closed');
  }
};

// Run the creation
createWorkingStudents();
