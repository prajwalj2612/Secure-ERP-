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

const createFacultyAccounts = async () => {
  try {
    console.log('🚀 Creating faculty accounts for each department...');
    
    // Get collections
    const User = mongoose.connection.collection('users');
    
    // Clear existing faculty accounts
    console.log('📋 Clearing existing faculty accounts...');
    await User.deleteMany({ role: 'faculty' });
    
    // Faculty data - one faculty member for each department
    const faculty = [
      {
        name: 'Dr. Rajesh Kumar',
        email: 'rajesh.kumar@college.edu',
        password: bcrypt.hashSync('Faculty123!', 10),
        role: 'faculty',
        department: 'Computer Science',
        employeeId: 'FAC001',
        designation: 'Professor',
        specialization: 'Artificial Intelligence',
        experience: 15,
        qualifications: 'Ph.D. in Computer Science'
      },
      {
        name: 'Dr. Priya Nair',
        email: 'priya.nair@college.edu',
        password: bcrypt.hashSync('Faculty123!', 10),
        role: 'faculty',
        department: 'Information Technology',
        employeeId: 'FAC002',
        designation: 'Associate Professor',
        specialization: 'Database Systems',
        experience: 12,
        qualifications: 'Ph.D. in Information Technology'
      },
      {
        name: 'Dr. Amit Sharma',
        email: 'amit.sharma@college.edu',
        password: bcrypt.hashSync('Faculty123!', 10),
        role: 'faculty',
        department: 'Electronics & Communication',
        employeeId: 'FAC003',
        designation: 'Professor',
        specialization: 'VLSI Design',
        experience: 18,
        qualifications: 'Ph.D. in Electronics Engineering'
      },
      {
        name: 'Dr. Sunita Reddy',
        email: 'sunita.reddy@college.edu',
        password: bcrypt.hashSync('Faculty123!', 10),
        role: 'faculty',
        department: 'Mechanical Engineering',
        employeeId: 'FAC004',
        designation: 'Associate Professor',
        specialization: 'Thermal Engineering',
        experience: 10,
        qualifications: 'Ph.D. in Mechanical Engineering'
      },
      {
        name: 'Dr. Vikram Singh',
        email: 'vikram.singh@college.edu',
        password: bcrypt.hashSync('Faculty123!', 10),
        role: 'faculty',
        department: 'Civil Engineering',
        employeeId: 'FAC005',
        designation: 'Professor',
        specialization: 'Structural Engineering',
        experience: 20,
        qualifications: 'Ph.D. in Civil Engineering'
      },
      {
        name: 'Dr. Kavita Patel',
        email: 'kavita.patel@college.edu',
        password: bcrypt.hashSync('Faculty123!', 10),
        role: 'faculty',
        department: 'Electrical Engineering',
        employeeId: 'FAC006',
        designation: 'Associate Professor',
        specialization: 'Power Systems',
        experience: 14,
        qualifications: 'Ph.D. in Electrical Engineering'
      }
    ];
    
    console.log('👨‍🏫 Creating faculty accounts...');
    await User.insertMany(faculty);
    console.log(`✅ Created ${faculty.length} faculty accounts`);
    
    // Verify creation
    const facultyCount = await User.countDocuments({ role: 'faculty' });
    
    console.log('\n🎉 Faculty accounts created successfully!');
    console.log(`📊 Total faculty accounts: ${facultyCount}`);
    
    console.log('\n📱 Faculty Login Credentials:');
    console.log('   Password for all accounts: Faculty123!');
    console.log('');
    
    faculty.forEach((fac, index) => {
      console.log(`   ${index + 1}. Email: ${fac.email}`);
      console.log(`      Name: ${fac.name}`);
      console.log(`      Department: ${fac.department}`);
      console.log(`      Designation: ${fac.designation}`);
      console.log(`      Employee ID: ${fac.employeeId}`);
      console.log(`      Specialization: ${fac.specialization}`);
      console.log('');
    });
    
    console.log('\n🌐 Faculty accounts are now ready for testing!');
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
  console.log('MongoDB connection is open, proceeding with faculty creation...');
  createFacultyAccounts();
});
