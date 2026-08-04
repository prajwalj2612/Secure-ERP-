const router = require("express").Router();
const User = require("../models/User");
const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const auth = require("../middleware/auth");
const { rbac } = require("../middleware/rbac");

// Migration: Move faculty users to Teacher collection (one-time)
router.post("/migrate-faculty", auth, rbac.isAdmin, async(req,res)=>{
 try {
  console.log("Starting faculty migration...");
  
  // Get all faculty users
  const facultyUsers = await User.find({role: "faculty"});
  console.log(`Found ${facultyUsers.length} faculty users to migrate`);
  
  let migrated = 0;
  let skipped = 0;
  
  for (const facultyUser of facultyUsers) {
    // Check if teacher already exists
    const existingTeacher = await Teacher.findOne({email: facultyUser.email});
    
    if (!existingTeacher) {
      // Create teacher record
      const teacher = new Teacher({
        name: facultyUser.name,
        email: facultyUser.email,
        department: facultyUser.department || 'General',
        subject: facultyUser.department || 'General', // Use department as subject for now
        experience: 0
      });
      
      await teacher.save();
      console.log(`Created teacher record for: ${facultyUser.name}`);
      migrated++;
    } else {
      console.log(`Teacher already exists for: ${facultyUser.name}`);
      skipped++;
    }
  }
  
  res.json({
    message: "Migration completed",
    migrated,
    skipped,
    total: facultyUsers.length
  });
  
 } catch (error) {
  console.error("Migration error:", error);
  res.status(500).json({ message: "Migration failed" });
 }
});

// Admin only routes
router.get("/stats", auth, rbac.isAdmin, async(req,res)=>{
 try {
  console.log("Admin stats request received");
  
  const students = await Student.countDocuments();
  const faculty = await Teacher.countDocuments();
  const studentSection = await User.countDocuments({role:"student_section"});
  const accounts = await User.countDocuments({role:"accounts"});

  console.log(`Counts - Students: ${students}, Faculty (Teachers): ${faculty}, StudentSection: ${studentSection}, Accounts: ${accounts}`);

  // Get teachers for department and course info
  const teachers = await Teacher.find({});
  console.log(`Teachers found: ${teachers.length}`);
  teachers.forEach(teacher => {
    console.log(`Teacher: ${teacher.name}, Dept: ${teacher.department}, Subject: ${teacher.subject}`);
  });
  
  // Count unique departments from teachers and students
  const teacherDepts = new Set(teachers.map(teacher => teacher.department).filter(Boolean));
  const studentDepts = new Set((await Student.distinct('branch')).filter(Boolean));
  const allDepartments = new Set([...teacherDepts, ...studentDepts]);

  // Count unique courses from teachers
  const courses = new Set(teachers.map(teacher => teacher.subject).filter(Boolean));

  // Count pending fees
  const Fee = require("../models/Fee");
  const pendingFees = await Fee.countDocuments({status: 'pending'});

  const statsData = {
   students,
   faculty,
   courses: courses.size,
   departments: allDepartments.size,
   studentSection,
   accounts,
   pendingFeesCount: pendingFees
  };

  console.log("Admin stats response:", statsData);
  res.json(statsData);
 } catch (error) {
  console.error("Admin stats error:", error);
  res.status(500).json({ message: "Failed to fetch stats" });
 }
});

// Get all users for admin management
router.get("/users", auth, rbac.isAdmin, async(req,res)=>{
 try {
  const users = await User.find({})
    .select('-password')
    .sort({ createdAt: -1 });
  
  res.json({ users });
 } catch (error) {
  console.error("Admin users error:", error);
  res.status(500).json({ message: "Failed to fetch users" });
 }
});

// Get all teachers (faculty) for admin management
router.get("/teachers", auth, rbac.isAdmin, async(req,res)=>{
 try {
  const teachers = await Teacher.find({})
    .sort({ createdAt: -1 });
  
  console.log(`Found ${teachers.length} teachers for admin panel`);
  
  res.json(teachers);
 } catch (error) {
  console.error("Admin teachers error:", error);
  res.status(500).json({ message: "Failed to fetch teachers" });
 }
});

// Create new teacher (faculty) record
router.post("/teachers", auth, rbac.isAdmin, async(req,res)=>{
 try {
  const { name, email, department, subject, experience } = req.body;
  
  // Check if teacher already exists
  const existingTeacher = await Teacher.findOne({ email });
  if (existingTeacher) {
    return res.status(400).json({ message: "Teacher with this email already exists" });
  }
  
  // Create new teacher
  const newTeacher = new Teacher({
    name,
    email,
    department,
    subject,
    experience: experience || 0
  });
  
  await newTeacher.save();
  res.status(201).json({ message: "Teacher created successfully", teacher: newTeacher });
 } catch (error) {
  console.error("Create teacher error:", error);
  res.status(500).json({ message: "Failed to create teacher" });
 }
});

// Update teacher record
router.put("/teachers/:id", auth, rbac.isAdmin, async(req,res)=>{
 try {
  const { id } = req.params;
  const { name, email, department, subject, experience } = req.body;
  
  const updatedTeacher = await Teacher.findByIdAndUpdate(
    id,
    { name, email, department, subject, experience },
    { new: true, runValidators: true }
  );
  
  if (!updatedTeacher) {
    return res.status(404).json({ message: "Teacher not found" });
  }
  
  res.json({ message: "Teacher updated successfully", teacher: updatedTeacher });
 } catch (error) {
  console.error("Update teacher error:", error);
  res.status(500).json({ message: "Failed to update teacher" });
 }
});

// Delete teacher record
router.delete("/teachers/:id", auth, rbac.isAdmin, async(req,res)=>{
 try {
  const { id } = req.params;
  
  const deletedTeacher = await Teacher.findByIdAndDelete(id);
  
  if (!deletedTeacher) {
    return res.status(404).json({ message: "Teacher not found" });
  }
  
  res.json({ message: "Teacher deleted successfully" });
 } catch (error) {
  console.error("Delete teacher error:", error);
  res.status(500).json({ message: "Failed to delete teacher" });
 }
});

// Create new user (admin only)
router.post("/users", auth, rbac.isAdmin, async(req,res)=>{
 try {
  const { name, email, password, role, department } = req.body;
  
  // Check if user already exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(400).json({ message: "Email already registered" });
  }
  
  // Create new user
  const bcrypt = require("bcryptjs");
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);
  
  const newUser = new User({
    name,
    email,
    password: hashedPassword,
    role,
    department
  });
  
  await newUser.save();
  res.status(201).json({ message: "User created successfully" });
 } catch (error) {
  console.error("Create user error:", error);
  res.status(500).json({ message: "Failed to create user" });
 }
});

module.exports = router;
