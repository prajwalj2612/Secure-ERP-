const mongoose = require('mongoose');

// Connect to MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/secure_erp')
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch((error) => {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  });

const checkStudents = async () => {
  try {
    console.log('🔍 Checking Student Accounts...\n');
    
    // Use direct MongoDB query
    const db = mongoose.connection.db;
    const usersCollection = db.collection('users');
    
    // Find student accounts
    const students = await usersCollection.find({ role: 'student' }).toArray();
    
    console.log(`📊 Found ${students.length} student accounts:`);
    
    if (students.length === 0) {
      console.log('❌ No student accounts found!');
      
      // Check all users to see what roles exist
      const allUsers = await usersCollection.find({}).toArray();
      console.log(`📋 Total users in database: ${allUsers.length}`);
      
      const roles = {};
      allUsers.forEach(user => {
        roles[user.role] = (roles[user.role] || 0) + 1;
      });
      
      console.log('📋 User roles found:');
      Object.entries(roles).forEach(([role, count]) => {
        console.log(`   ${role}: ${count}`);
      });
      
      return;
    }
    
    // Display first few students
    students.slice(0, 3).forEach((student, index) => {
      console.log(`   ${index + 1}. ${student.name}`);
      console.log(`      Email: ${student.email}`);
      console.log(`      Role: ${student.role}`);
      console.log(`      Password: ${student.password ? '✅ Set' : '❌ Not set'}`);
      console.log('');
    });
    
    console.log('✅ Student login should work with these credentials:');
    console.log(`   Email: ${students[0].email}`);
    console.log('   Password: Student123!');
    console.log('   Role: student');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('\n📚 Database connection closed');
  }
};

mongoose.connection.once('open', checkStudents);
