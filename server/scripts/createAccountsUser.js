const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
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

const createAccountsUser = async () => {
  try {
    console.log('🚀 Creating Accounts user account...');
    
    // Check if Accounts user already exists
    const existingUser = await User.findOne({ email: 'accounts@college.edu' });
    if (existingUser) {
      console.log('⚠️  Accounts user already exists. Updating password...');
      existingUser.password = bcrypt.hashSync('Accounts123!', 10);
      await existingUser.save();
      console.log('✅ Accounts user password updated successfully!');
    } else {
      // Create new Accounts user
      const accountsUser = new User({
        name: 'Accounts Department',
        email: 'accounts@college.edu',
        password: bcrypt.hashSync('Accounts123!', 10),
        role: 'accounts',
        department: 'Accounts'
      });
      
      await accountsUser.save();
      console.log('✅ Accounts user created successfully!');
    }
    
    console.log('\n📱 Accounts Login Credentials:');
    console.log('   Email: accounts@college.edu');
    console.log('   Password: Accounts123!');
    console.log('   Role: accounts');
    console.log('   Department: Accounts');
    
    console.log('\n🌐 Ready for testing!');
    console.log('📱 Frontend: http://localhost:3000/login');
    console.log('🔗 Backend: http://localhost:5000/api');
    
  } catch (error) {
    console.error('❌ Error creating Accounts user:', error);
  } finally {
    await mongoose.connection.close();
    console.log('📚 Database connection closed');
  }
};

// Run the script
createAccountsUser();
