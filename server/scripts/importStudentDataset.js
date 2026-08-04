const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Student = require('../models/Student');
const User = require('../models/User');
const Result = require('../models/Result');
const Attendance = require('../models/Attendance');
const Fee = require('../models/Fee');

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

// Student data generator
const generateStudentDataset = () => {
  const firstNames = [
    'Arjun', 'Priya', 'Rahul', 'Anjali', 'Vikram', 'Kavita', 'Rohit', 'Meera',
    'Amit', 'Sneha', 'Karan', 'Neha', 'Aditya', 'Divya', 'Raj', 'Pooja',
    'Vivek', 'Swati', 'Manish', 'Rashmi', 'Suresh', 'Anita', 'Deepak', 'Kirti',
    'Nitin', 'Shweta', 'Pankaj', 'Rekha', 'Mohan', 'Sunita', 'Ravi', 'Geeta',
    'Ajay', 'Madhuri', 'Sanjay', 'Komal', 'Vijay', 'Rashmi', 'Alok', 'Pinky',
    'Ramesh', 'Ankita', 'Dinesh', 'Jyoti', 'Harsh', 'Bhawna', 'Gopal', 'Richa'
  ];

  const lastNames = [
    'Sharma', 'Verma', 'Gupta', 'Kumar', 'Singh', 'Yadav', 'Jain', 'Agarwal',
    'Patel', 'Reddy', 'Nair', 'Menon', 'Iyer', 'Pillai', 'Rao', 'Murthy',
    'Chopra', 'Malhotra', 'Kapoor', 'Khanna', 'Bhatia', 'Chauhan', 'Saxena',
    'Mishra', 'Dubey', 'Pandey', 'Tiwari', 'Tripathi', 'Upadhyay', 'Dixit'
  ];

  const departments = [
    'Computer Science', 'Information Technology', 'Electronics & Communication',
    'Mechanical Engineering', 'Civil Engineering', 'Electrical Engineering'
  ];

  const courses = {
    'Computer Science': 'B.E. Computer Science and Engineering',
    'Information Technology': 'B.E. Information Technology',
    'Electronics & Communication': 'B.E. Electronics and Communication Engineering',
    'Mechanical Engineering': 'B.E. Mechanical Engineering',
    'Civil Engineering': 'B.E. Civil Engineering',
    'Electrical Engineering': 'B.E. Electrical Engineering'
  };

  const students = [];
  
  for (let i = 1; i <= 50; i++) {
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
    const department = departments[Math.floor(Math.random() * departments.length)];
    
    const student = {
      studentIdNo: `STU${String(i).padStart(4, '0')}`,
      name: `${firstName} ${lastName}`,
      rollNo: generateRollNumber(department, i),
      className: `${department} - Semester ${Math.floor(Math.random() * 8) + 1}`,
      division: ['A', 'B', 'C'][Math.floor(Math.random() * 3)],
      branch: department,
      yearOfStudy: Math.floor(Math.random() * 4) + 1,
      attendanceRate: 70 + Math.floor(Math.random() * 30), // 70-100%
      averageMarks: 50 + Math.floor(Math.random() * 50), // 50-100%
      feeStatus: Math.random() > 0.3 ? 'cleared' : 'pending'
    };
    
    students.push(student);
  }
  
  return students;
};

const generateRollNumber = (department, index) => {
  const deptCodes = {
    'Computer Science': 'CS',
    'Information Technology': 'IT',
    'Electronics & Communication': 'EC',
    'Mechanical Engineering': 'ME',
    'Civil Engineering': 'CE',
    'Electrical Engineering': 'EE'
  };
  
  const year = 20 + Math.floor(Math.random() * 4);
  const deptCode = deptCodes[department];
  const rollNum = String(index).padStart(3, '0');
  
  return `${year}${deptCode}${rollNum}`;
};

const generateUserCredentials = (student) => {
  const email = `${student.name.toLowerCase().replace(' ', '')}${student.studentIdNo}@college.edu`;
  const password = 'Student123!'; // Default password for all students
  return {
    name: student.name,
    email,
    password: bcrypt.hashSync(password, 10),
    role: 'student',
    department: student.branch
  };
};

const generateResults = (studentId, department, yearOfStudy) => {
  const subjects = {
    'Computer Science': ['Data Structures', 'Algorithms', 'Database Systems', 'Operating Systems', 'Computer Networks', 'Software Engineering'],
    'Information Technology': ['Web Development', 'Database Management', 'Network Security', 'Cloud Computing', 'DevOps', 'Machine Learning'],
    'Electronics & Communication': ['Digital Electronics', 'Analog Circuits', 'Communication Systems', 'Signal Processing', 'VLSI Design', 'Embedded Systems'],
    'Mechanical Engineering': ['Thermodynamics', 'Fluid Mechanics', 'Machine Design', 'Manufacturing Processes', 'Heat Transfer', 'Automobile Engineering'],
    'Civil Engineering': ['Structural Analysis', 'Concrete Technology', 'Transportation Engineering', 'Geotechnical Engineering', 'Environmental Engineering', 'Construction Management'],
    'Electrical Engineering': ['Circuit Theory', 'Power Systems', 'Electrical Machines', 'Control Systems', 'Power Electronics', 'Renewable Energy']
  };

  const results = [];
  const departmentSubjects = subjects[department] || subjects['Computer Science'];
  
  // Generate results for completed semesters (2 semesters per year)
  for (let sem = 1; sem < yearOfStudy * 2; sem++) {
    for (const subject of departmentSubjects.slice(0, 6)) {
      const marks = 40 + Math.floor(Math.random() * 60); // Marks between 40-100
      results.push({
        studentId,
        subject,
        semester: sem,
        marks,
        maxMarks: 100,
        grade: getGrade(marks),
        examDate: new Date(2024, (sem - 1) * 4, Math.floor(Math.random() * 28) + 1),
        academicYear: `2023-${2024}`
      });
    }
  }
  
  return results;
};

const generateAttendance = (studentId, yearOfStudy) => {
  const attendance = [];
  const currentDate = new Date();
  const startDate = new Date(currentDate.getFullYear(), 0, 1);
  
  // Generate attendance records for the current year
  for (let date = new Date(startDate); date <= currentDate; date.setDate(date.getDate() + 1)) {
    // Skip weekends
    if (date.getDay() === 0 || date.getDay() === 6) continue;
    
    // Random attendance status
    const rand = Math.random();
    let status;
    if (rand < 0.8) status = 'present';
    else if (rand < 0.95) status = 'absent';
    else status = 'leave';
    
    attendance.push({
      studentId,
      date: new Date(date),
      status,
      semester: yearOfStudy * 2, // Current semester
      academicYear: '2023-2024'
    });
  }
  
  return attendance;
};

const generateFeeRecords = (studentId, department) => {
  const feeStructure = {
    'Computer Science': 120000,
    'Information Technology': 110000,
    'Electronics & Communication': 115000,
    'Mechanical Engineering': 100000,
    'Civil Engineering': 95000,
    'Electrical Engineering': 105000
  };
  
  const totalFee = feeStructure[department] || 100000;
  const feeRecords = [];
  
  // Generate fee records for 4 years
  for (let year = 1; year <= 4; year++) {
    const paidAmount = Math.floor(totalFee * (0.7 + Math.random() * 0.3)); // 70-100% paid
    const status = paidAmount >= totalFee ? 'paid' : 'partial';
    
    feeRecords.push({
      studentId,
      academicYear: `${2020 + year - 1}-${2020 + year}`,
      totalAmount: totalFee,
      paidAmount,
      dueAmount: totalFee - paidAmount,
      status,
      dueDate: new Date(2020 + year, 5, 15), // June 15th each year
      paidDate: status === 'paid' ? new Date(2020 + year, 3, Math.floor(Math.random() * 30) + 1) : null
    });
  }
  
  return feeRecords;
};

const getGrade = (marks) => {
  if (marks >= 90) return 'A+';
  if (marks >= 80) return 'A';
  if (marks >= 70) return 'B+';
  if (marks >= 60) return 'B';
  if (marks >= 50) return 'C';
  if (marks >= 40) return 'D';
  return 'F';
};

const importStudentDataset = async () => {
  try {
    console.log('🚀 Starting student dataset import...');
    
    // Clear existing data
    console.log('📋 Clearing existing student data...');
    await Student.deleteMany({});
    await User.deleteMany({ role: 'student' });
    await Result.deleteMany({});
    await Attendance.deleteMany({});
    await Fee.deleteMany({});
    
    // Generate student dataset
    const students = generateStudentDataset();
    console.log(`📊 Generated ${students.length} student records`);
    
    let importedStudents = 0;
    let importedUsers = 0;
    let importedResults = 0;
    let importedAttendance = 0;
    let importedFees = 0;
    
    // Import students and their related data
    for (const studentData of students) {
      try {
        // Create student record
        const student = new Student(studentData);
        await student.save();
        importedStudents++;
        
        // Create user credentials
        const userData = generateUserCredentials(studentData);
        const user = new User(userData);
        await user.save();
        importedUsers++;
        
        // Generate academic results
        const results = generateResults(student._id, studentData.branch, studentData.yearOfStudy);
        if (results.length > 0) {
          await Result.insertMany(results);
          importedResults += results.length;
        }
        
        // Generate attendance records
        const attendance = generateAttendance(student._id, studentData.yearOfStudy);
        if (attendance.length > 0) {
          await Attendance.insertMany(attendance);
          importedAttendance += attendance.length;
        }
        
        // Generate fee records
        const fees = generateFeeRecords(student._id, studentData.branch);
        await Fee.insertMany(fees);
        importedFees += fees.length;
        
        if (importedStudents % 10 === 0) {
          console.log(`✅ Imported ${importedStudents} students...`);
        }
        
      } catch (error) {
        console.error(`❌ Error importing student ${studentData.name}:`, error.message);
      }
    }
    
    console.log('\n🎉 Student dataset import completed successfully!');
    console.log(`📊 Import Summary:`);
    console.log(`   - Students: ${importedStudents}`);
    console.log(`   - User Accounts: ${importedUsers}`);
    console.log(`   - Academic Results: ${importedResults}`);
    console.log(`   - Attendance Records: ${importedAttendance}`);
    console.log(`   - Fee Records: ${importedFees}`);
    console.log(`\n🔑 Default Password for all students: Student123!`);
    console.log(`\n📱 Sample Login Credentials:`);
    console.log(`   Email: arjunsharma1@college.edu`);
    console.log(`   Password: Student123!`);
    console.log(`   Role: Student`);
    
  } catch (error) {
    console.error('❌ Error during dataset import:', error);
  } finally {
    await mongoose.connection.close();
    console.log('📚 Database connection closed');
  }
};

// Run the import
importStudentDataset();
