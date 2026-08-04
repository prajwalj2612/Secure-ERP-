const router = require("express").Router();
const User = require("../models/User");
const Student = require("../models/Student");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { appendLoginAudit } = require("../utils/loginAudit");

function isStrongPassword(password) {
  const value = String(password || "");
  return (
    value.length >= 8 &&
    /[a-z]/.test(value) &&
    /[A-Z]/.test(value) &&
    /\d/.test(value) &&
    /[^A-Za-z\d]/.test(value)
  );
}

router.post("/signup", async (req, res) => {
  try {
    const { name, email, password, role, department } = req.body;

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ message: "Please enter a valid email address" });
    }

    if (!isStrongPassword(password)) {
      return res.status(400).json({
        message:
          "Password must be at least 8 characters and include one uppercase letter, one lowercase letter, one number, and one special character",
      });
    }

    const normalizedEmail = email.toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ message: "Email already registered" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      name,
      email: normalizedEmail,
      password: hashedPassword,
      role,
      department,
    });

    await newUser.save();

    // If role is student, create a corresponding Student record
    if (role === 'student') {
      const studentIdNo = `STU${Date.now()}${Math.floor(Math.random() * 1000)}`;
      const rollNo = `ROLL${Date.now()}${Math.floor(Math.random() * 1000)}`;
      
      const newStudent = new Student({
        studentIdNo,
        name,
        rollNo,
        className: 'Not Assigned',
        division: 'A',
        branch: department || 'General',
        yearOfStudy: 1,
        attendanceRate: 0,
        averageMarks: 0,
        feeStatus: 'pending',
        admissionStatus: 'pending'
      });

      await newStudent.save();
      console.log(`Student record created for ${name} with ID: ${studentIdNo}`);
    }

    res.status(201).json({ message: "User registered successfully" });
  } catch (err) {
    console.error("Signup Error:", err);
    res.status(500).json({ message: "Internal Server Error during signup" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ message: "Please enter a valid email address" });
    }

    const normalizedEmail = email.toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (role && user.role !== role) {
      return res.status(401).json({ message: `Access denied. You are registered as a ${user.role}.` });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = jwt.sign({ id: user._id, role: user.role }, "secretKey", { expiresIn: "1d" });
    appendLoginAudit(user);

    res.status(200).json({
      token,
      role: user.role,
      name: user.name,
      id: user._id,
      department: user.department || "",
      email: user.email,
    });
  } catch (err) {
    console.error("Login Error:", err);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

module.exports = router;
