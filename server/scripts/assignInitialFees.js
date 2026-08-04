const mongoose = require('mongoose');
const Fee = require('../models/Fee');
const Student = require('../models/Student');

// Connect to MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/secure_erp', {
  serverSelectionTimeoutMS: 30000,
}).then(() => {
  console.log('✅ Connected to MongoDB');
}).catch((error) => {
  console.error('❌ MongoDB connection error:', error);
  process.exit(1);
});

const assignInitialFees = async () => {
  try {
    console.log('🚀 Assigning initial fees to all students...');
    
    // Get all students
    const students = await Student.find({});
    console.log(`📊 Found ${students.length} students`);
    
    let assignedCount = 0;
    let skippedCount = 0;
    
    for (const student of students) {
      try {
        // Check if student already has a tuition fee
        const existingFee = await Fee.findOne({ 
          studentId: student._id, 
          feeType: 'tuition' 
        });
        
        if (existingFee) {
          console.log(`⏭️  Skipped: ${student.name} - Already has tuition fee`);
          skippedCount++;
          continue;
        }
        
        // Assign tuition fee of 100000
        const fee = new Fee({
          studentId: student._id,
          studentName: student.name,
          studentRollNo: student.rollNo,
          className: student.className,
          branch: student.branch,
          yearOfStudy: student.yearOfStudy,
          feeType: 'tuition',
          amount: 100000,
          description: 'Annual tuition fee',
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
          status: 'pending'
        });
        
        await fee.save();
        assignedCount++;
        console.log(`✅ Assigned: ${student.name} - ₹100,000 tuition fee`);
        
        // Update student fee status
        student.feeStatus = 'pending';
        await student.save();
        
      } catch (error) {
        console.error(`❌ Error assigning fee to ${student.name}:`, error.message);
      }
    }
    
    console.log('\n🎉 Initial fee assignment completed!');
    console.log(`📊 Summary:`);
    console.log(`   - Total Students: ${students.length}`);
    console.log(`   - Fees Assigned: ${assignedCount}`);
    console.log(`   - Skipped (already has fee): ${skippedCount}`);
    
    // Verify fees
    const totalFees = await Fee.countDocuments({ feeType: 'tuition' });
    const pendingFees = await Fee.countDocuments({ feeType: 'tuition', status: 'pending' });
    
    console.log(`\n✅ Verification:`);
    console.log(`   - Total tuition fees in database: ${totalFees}`);
    console.log(`   - Pending tuition fees: ${pendingFees}`);
    
    console.log('\n🌐 Ready for testing!');
    console.log('📱 Login as Accounts to process payments:');
    console.log('   Email: accounts@college.edu');
    console.log('   Password: Accounts123!');
    
  } catch (error) {
    console.error('❌ Error during fee assignment:', error);
  } finally {
    await mongoose.connection.close();
    console.log('📚 Database connection closed');
  }
};

// Run the assignment
assignInitialFees();
