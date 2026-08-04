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

// Generate 50 students
const generateStudents = () => {
  const firstNames = [
    'Arjun', 'Priya', 'Rahul', 'Anjali', 'Vikram', 'Kavita', 'Rohit', 'Meera',
    'Amit', 'Sneha', 'Karan', 'Neha', 'Aditya', 'Divya', 'Raj', 'Pooja',
    'Vivek', 'Swati', 'Manish', 'Rashmi', 'Suresh', 'Anita', 'Deepak', 'Kirti',
    'Nitin', 'Shweta', 'Pankaj', 'Rekha', 'Mohan', 'Sunita', 'Ravi', 'Geeta',
    'Ajay', 'Madhuri', 'Sanjay', 'Komal', 'Vijay', 'Bhawna', 'Gopal', 'Richa',
    'Ramesh', 'Ankita', 'Dinesh', 'Jyoti', 'Harsh', 'Bhawna', 'Gopal', 'Richa'
  ];

  const lastNames = [
    'Sharma', 'Verma', 'Gupta', 'Kumar', 'Singh', 'Yadav', 'Jain', 'Agarwal',
    'Patel', 'Reddy', 'Nair', 'Menon', 'Iyer', 'Pillai', 'Rao', 'Murthy'
  ];

  const departments = [
    'Computer Science', 'Information Technology', 'Electronics & Communication',
    'Mechanical Engineering', 'Civil Engineering', 'Electrical Engineering'
  ];

  const students = [];
  
  for (let i = 1; i <= 50; i++) {
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
    const department = departments[Math.floor(Math.random() * departments.length)];
    
    const student = {
      studentIdNo: `STU${String(i).padStart(4, '0')}`,
      name: `${firstName} ${lastName}`,
      rollNo: `${21}${department.substring(0, 2).toUpperCase()}${String(i).padStart(3, '0')}`,
      className: `${department.substring(0, 3).toUpperCase()}${Math.floor(Math.random() * 4) + 1}`,
      division: ['A', 'B', 'C'][Math.floor(Math.random() * 3)],
      branch: department,
      yearOfStudy: Math.floor(Math.random() * 4) + 1,
      attendanceRate: 70 + Math.floor(Math.random() * 30),
      averageMarks: 50 + Math.floor(Math.random() * 50),
      feeStatus: Math.random() > 0.3 ? 'cleared' : 'pending'
    };
    
    students.push(student);
  }
  
  return students;
};

const importStudents = async () => {
  try {
    console.log('🚀 Starting simple student import...');
    
    // Clear existing student data
    console.log('📋 Clearing existing student data...');
    await Student.deleteMany({});
    await User.deleteMany({ role: 'student' });
    
    // Generate students
    const students = generateStudents();
    console.log(`📊 Generated ${students.length} student records`);
    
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
        
        if (importedStudents % 10 === 0) {
          console.log(`✅ Imported ${importedStudents} students...`);
        }
        
      } catch (error) {
        console.error(`❌ Error importing student ${studentData.name}:`, error.message);
      }
    }
    
    console.log('\n🎉 Student import completed successfully!');
    console.log(`📊 Import Summary:`);
    console.log(`   - Students: ${importedStudents}`);
    console.log(`   - User Accounts: ${importedUsers}`);
    console.log(`\n🔑 Default Password for all students: Student123!`);
    console.log(`\n📱 Sample Login Credentials:`);
    console.log(`   Email: arjunsharmaSTU0001@college.edu`);
    console.log(`   Password: Student123!`);
    console.log(`   Role: Student`);
    
    // Show first 5 student credentials
    console.log(`\n📋 First 5 Student Accounts:`);
    const firstStudents = students.slice(0, 5);
    firstStudents.forEach((student, index) => {
      const email = `${student.name.toLowerCase().replace(' ', '')}${student.studentIdNo}@college.edu`;
      console.log(`   ${index + 1}. Email: ${email} | Password: Student123! | Name: ${student.name}`);
    });
    
  } catch (error) {
    console.error('❌ Error during import:', error);
  } finally {
    await mongoose.connection.close();
    console.log('📚 Database connection closed');
  }
};

// Run the import
importStudents();
