const router = require("express").Router();
const mongoose = require("mongoose");
const Student = require("../models/Student");
const User = require("../models/User");
const Result = require("../models/Result");
const Attendance = require("../models/Attendance");
const auth = require("../middleware/auth");
const { rbac } = require("../middleware/rbac");

// Get faculty dashboard data
router.get("/dashboard", auth, rbac.isFaculty, async (req, res) => {
  try {
    const faculty = req.user;

    // Get students in faculty's department
    const students = await Student.find({ branch: faculty.department });
    const totalStudents = students.length;

    // Get student progress data for faculty's department
    const Progress = mongoose.connection.collection('studentprogress');
    const studentProgress = await Progress.find({ facultyId: faculty._id }).toArray();

    // Calculate department statistics
    const avgAttendance = students.reduce((sum, student) => sum + student.attendanceRate, 0) / totalStudents;
    const avgMarks = students.reduce((sum, student) => sum + student.averageMarks, 0) / totalStudents;

    // Risk level distribution
    const riskDistribution = {
      HIGH: studentProgress.filter(p => p.riskLevel === 'HIGH').length,
      MEDIUM: studentProgress.filter(p => p.riskLevel === 'MEDIUM').length,
      LOW: studentProgress.filter(p => p.riskLevel === 'LOW').length
    };

    // Get recent attendance records
    const recentAttendance = await Attendance.find({ 
      department: faculty.department 
    })
    .sort({ date: -1 })
    .limit(10)
    .populate('studentId', 'name rollNo');

    // Get recent results
    const recentResults = await Result.find({ 
      branch: faculty.department 
    })
    .sort({ resultDate: -1 })
    .limit(10)
    .populate('studentId', 'name rollNo');

    res.json({
      faculty: {
        name: faculty.name,
        department: faculty.department,
        designation: faculty.designation,
        totalStudents
      },
      statistics: {
        totalStudents,
        averageAttendance: Math.round(avgAttendance),
        averageMarks: Math.round(avgMarks),
        totalSubjects: 6,
        classesToday: 4,
        riskDistribution
      },
      recentAttendance,
      recentResults,
      studentProgress: studentProgress.slice(0, 10) // Top 10 recent progress updates
    });

  } catch (error) {
    console.error("Faculty dashboard error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Get students in faculty's department
router.get("/students", auth, rbac.isFaculty, async (req, res) => {
  try {
    const faculty = req.user;
    
    console.log("Faculty user:", {
      id: faculty._id,
      name: faculty.name,
      department: faculty.department,
      role: faculty.role
    });

    if (!faculty.department) {
      console.error("Faculty user has no department set");
      return res.status(400).json({ 
        message: "Faculty department not set",
        faculty: { name: faculty.name, department: faculty.department }
      });
    }

    const students = await Student.find({ branch: faculty.department })
      .select('studentIdNo name rollNo className division yearOfStudy attendanceRate averageMarks feeStatus')
      .sort({ name: 1 });

    console.log(`Found ${students.length} students for department: ${faculty.department}`);
    console.log("Student data sample:", students.map(s => ({
      name: s.name,
      attendanceRate: s.attendanceRate,
      averageMarks: s.averageMarks,
      feeStatus: s.feeStatus
    })));

    // If no students found, try case-insensitive search
    if (students.length === 0) {
      console.log("No students found, trying case-insensitive search");
      const allStudents = await Student.find({});
      const matchingStudents = allStudents.filter(s => 
        s.branch && s.branch.toLowerCase() === faculty.department.toLowerCase()
      );
      
      if (matchingStudents.length > 0) {
        console.log(`Found ${matchingStudents.length} students with case-insensitive match`);
        return res.json({
          students: matchingStudents,
          department: faculty.department,
          totalStudents: matchingStudents.length
        });
      }
      
      // Log all available departments for debugging
      const allDepartments = [...new Set(allStudents.map(s => s.branch))];
      console.log("Available departments in database:", allDepartments);
    }

    res.json({
      students,
      department: faculty.department,
      totalStudents: students.length
    });

  } catch (error) {
    console.error("Get students error:", error);
    res.status(500).json({ message: "Internal server error", error: error.message });
  }
});

// Mark attendance for students
router.post("/attendance/mark", auth, rbac.isFaculty, async (req, res) => {
  try {
    const faculty = req.user;

    console.log("Attendance request body:", req.body);

    const { date, subject, records } = req.body;

    if (!date || !subject || !records || !Array.isArray(records)) {
      console.log("Invalid attendance data - missing fields");
      return res.status(400).json({ message: "Invalid attendance data" });
    }

    console.log("Processing attendance records:", records);

    const attendancePromises = records.map(async (record) => {
      console.log("Creating attendance record for:", record);
      
      const attendance = new Attendance({
        studentId: record.studentId,
        studentName: record.studentName,
        attendanceDate: date,
        lectureName: subject,
        className: record.className || '',
        branch: faculty.department,
        department: faculty.department,
        yearOfStudy: record.semester || 1,
        status: record.status === 'present' ? 'Present' : 'Absent',
        markedBy: faculty._id.toString(),
        markedByName: faculty.name
      });

      return attendance.save();
    });

    await Promise.all(attendancePromises);

    // Update student attendance rates
    for (const record of records) {
      const studentAttendances = await Attendance.find({
        studentId: record.studentId,
        status: { $in: ['Present', 'Absent'] }
      });

      const totalClasses = await Attendance.countDocuments({
        studentId: record.studentId
      });

      const attendanceRate = totalClasses > 0 ? Math.round((studentAttendances.length / totalClasses) * 100) : 0;

      await Student.findByIdAndUpdate(record.studentId, {
        attendanceRate
      });
    }

    res.json({
      message: "Attendance marked successfully",
      markedCount: records.length,
      date,
      subject
    });

  } catch (error) {
    console.error("Mark attendance error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Get attendance history
router.get("/attendance/history", auth, rbac.isFaculty, async (req, res) => {
  try {
    const faculty = req.user;

    const { startDate, endDate, subject } = req.query;

    const query = { department: faculty.department };
    
    if (startDate && endDate) {
      query.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    if (subject) {
      query.subject = subject;
    }

    const attendance = await Attendance.find(query)
      .sort({ date: -1 })
      .populate('studentId', 'name rollNo');

    res.json({ attendance });

  } catch (error) {
    console.error("Get attendance history error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Add/update student results
router.post("/results/add", auth, rbac.isFaculty, async (req, res) => {
  try {
    const faculty = req.user;

    const { examName, subject, results, examDate, maxMarks = 100 } = req.body;

    if (!examName || !subject || !results || !Array.isArray(results)) {
      return res.status(400).json({ message: "Invalid result data" });
    }

    const resultPromises = results.map(async (record) => {
      const grade = calculateGrade(record.marksObtained, maxMarks);
      
      const result = new Result({
        studentId: record.studentId,
        studentName: record.studentName,
        rollNo: record.rollNo,
        className: record.className,
        branch: faculty.department,
        subjectName: subject,
        examName,
        marksObtained: record.marksObtained,
        totalMarks: maxMarks,
        grade,
        resultDate: new Date(examDate || Date.now()),
        semester: record.semester || 1,
        academicYear: '2023-2024'
      });

      return result.save();
    });

    await Promise.all(resultPromises);

    // Update student average marks
    for (const record of results) {
      const studentResults = await Result.find({
        studentId: record.studentId
      });

      const totalMarks = studentResults.reduce((sum, result) => sum + result.marksObtained, 0);
      const totalPossibleMarks = studentResults.reduce((sum, result) => sum + result.totalMarks, 0);
      const averageMarks = totalPossibleMarks > 0 ? Math.round((totalMarks / totalPossibleMarks) * 100) : 0;

      await Student.findByIdAndUpdate(record.studentId, {
        averageMarks
      });
    }

    res.json({
      message: "Results added successfully",
      resultsCount: results.length,
      examName,
      subject
    });

  } catch (error) {
    console.error("Add results error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Get results for faculty's department
router.get("/results", auth, rbac.isFaculty, async (req, res) => {
  try {
    const faculty = req.user;

    const { subject, examName, semester } = req.query;

    const query = { branch: faculty.department };
    
    if (subject) query.subjectName = subject;
    if (examName) query.examName = examName;
    if (semester) query.semester = parseInt(semester);

    const results = await Result.find(query)
      .sort({ resultDate: -1 })
      .populate('studentId', 'name rollNo');

    res.json({ results });

  } catch (error) {
    console.error("Get results error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Get subjects for faculty's department
router.get("/subjects", auth, rbac.isFaculty, async (req, res) => {
  try {
    const faculty = req.user;

    const departmentSubjects = {
      'Computer Science': [
        'Data Structures',
        'Algorithms',
        'Database Systems',
        'Operating Systems',
        'Computer Networks',
        'Software Engineering',
        'Artificial Intelligence',
        'Machine Learning'
      ],
      'Information Technology': [
        'Web Development',
        'Database Management',
        'Network Security',
        'Cloud Computing',
        'DevOps',
        'Software Testing',
        'Big Data Analytics',
        'Mobile Application Development'
      ],
      'Electronics & Communication': [
        'Digital Electronics',
        'Analog Circuits',
        'Communication Systems',
        'Signal Processing',
        'VLSI Design',
        'Embedded Systems',
        'Microwave Engineering',
        'Digital Signal Processing'
      ],
      'Mechanical Engineering': [
        'Thermodynamics',
        'Fluid Mechanics',
        'Machine Design',
        'Manufacturing Processes',
        'Heat Transfer',
        'Automobile Engineering',
        'Industrial Engineering',
        'Robotics'
      ],
      'Civil Engineering': [
        'Structural Analysis',
        'Concrete Technology',
        'Transportation Engineering',
        'Geotechnical Engineering',
        'Environmental Engineering',
        'Construction Management',
        'Surveying',
        'Hydraulics'
      ],
      'Electrical Engineering': [
        'Circuit Theory',
        'Power Systems',
        'Electrical Machines',
        'Control Systems',
        'Power Electronics',
        'Renewable Energy',
        'Electrical Measurements',
        'High Voltage Engineering'
      ]
    };

    const subjects = departmentSubjects[faculty.department] || [];

    res.json({
      department: faculty.department,
      subjects
    });

  } catch (error) {
    console.error("Get subjects error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Get student progress for faculty's department
router.get("/student-progress", auth, rbac.isFaculty, async (req, res) => {
  try {
    const faculty = req.user;

    const { studentId, riskLevel } = req.query;
    
    const Progress = mongoose.connection.collection('studentprogress');
    let query = { facultyId: faculty._id };
    
    if (studentId) {
      query.studentId = mongoose.Types.ObjectId(studentId);
    }
    
    if (riskLevel) {
      query.riskLevel = riskLevel;
    }

    const studentProgress = await Progress.find(query).sort({ lastUpdated: -1 }).toArray();

    res.json({
      studentProgress,
      totalStudents: studentProgress.length,
      department: faculty.department
    });

  } catch (error) {
    console.error("Get student progress error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Get detailed progress for a specific student
router.get("/student-progress/:studentId", auth, rbac.isFaculty, async (req, res) => {
  try {
    const faculty = req.user;
    const { studentId } = req.params;

    const Progress = mongoose.connection.collection('studentprogress');
    const studentProgress = await Progress.findOne({ 
      studentId: new mongoose.Types.ObjectId(studentId),
      facultyId: faculty._id 
    });

    if (!studentProgress) {
      return res.status(404).json({ message: "Student progress not found" });
    }

    // Get additional student details
    const student = await Student.findById(studentId);
    
    // Get attendance history
    const attendanceHistory = await Attendance.find({ 
      studentId: new mongoose.Types.ObjectId(studentId),
      department: faculty.department 
    }).sort({ date: -1 }).limit(30);

    // Get results history
    const resultsHistory = await Result.find({ 
      studentId: new mongoose.Types.ObjectId(studentId),
      branch: faculty.department 
    }).sort({ resultDate: -1 }).limit(20);

    res.json({
      studentProgress,
      studentDetails: student,
      attendanceHistory,
      resultsHistory
    });

  } catch (error) {
    console.error("Get detailed student progress error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Update student progress (faculty can add notes/recommendations)
router.put("/student-progress/:studentId", auth, rbac.isFaculty, async (req, res) => {
  try {
    const faculty = req.user;
    const { studentId } = req.params;
    const { notes, recommendations, riskLevel } = req.body;

    const Progress = mongoose.connection.collection('studentprogress');
    
    const updateData = {
      lastUpdated: new Date(),
      updatedBy: faculty.name
    };

    if (notes) updateData.notes = notes;
    if (recommendations) updateData.recommendations = recommendations;
    if (riskLevel) updateData.riskLevel = riskLevel;

    const result = await Progress.updateOne(
      { 
        studentId: mongoose.Types.ObjectId(studentId),
        facultyId: faculty._id 
      },
      { $set: updateData }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "Student progress not found" });
    }

    res.json({
      message: "Student progress updated successfully",
      updatedFields: Object.keys(updateData)
    });

  } catch (error) {
    console.error("Update student progress error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Get department analytics
router.get("/analytics", auth, rbac.isFaculty, async (req, res) => {
  try {
    const faculty = req.user;

    const Progress = mongoose.connection.collection('studentprogress');
    const Student = mongoose.connection.collection('students');
    
    // Get all students in faculty's department
    const students = await Student.find({ branch: faculty.department }).toArray();
    const studentProgress = await Progress.find({ facultyId: faculty._id }).toArray();

    // Performance distribution
    const performanceDistribution = {
      excellent: studentProgress.filter(p => p.overallPerformance >= 85).length,
      good: studentProgress.filter(p => p.overallPerformance >= 70 && p.overallPerformance < 85).length,
      average: studentProgress.filter(p => p.overallPerformance >= 55 && p.overallPerformance < 70).length,
      poor: studentProgress.filter(p => p.overallPerformance < 55).length
    };

    // Attendance distribution
    const attendanceDistribution = {
      excellent: studentProgress.filter(p => p.overallAttendance >= 90).length,
      good: studentProgress.filter(p => p.overallAttendance >= 75 && p.overallAttendance < 90).length,
      average: studentProgress.filter(p => p.overallAttendance >= 60 && p.overallAttendance < 75).length,
      poor: studentProgress.filter(p => p.overallAttendance < 60).length
    };

    // Subject-wise performance
    const subjectPerformance = {};
    studentProgress.forEach(progress => {
      if (progress.subjectWiseProgress) {
        progress.subjectWiseProgress.forEach(subject => {
          if (!subjectPerformance[subject.subject]) {
            subjectPerformance[subject.subject] = {
              totalMarks: 0,
              maxMarks: 0,
              studentCount: 0
            };
          }
          subjectPerformance[subject.subject].totalMarks += subject.marks;
          subjectPerformance[subject.subject].maxMarks += subject.maxMarks;
          subjectPerformance[subject.subject].studentCount += 1;
        });
      }
    });

    // Calculate averages for each subject
    Object.keys(subjectPerformance).forEach(subject => {
      const data = subjectPerformance[subject];
      subjectPerformance[subject].average = data.maxMarks > 0 ? 
        Math.round((data.totalMarks / data.maxMarks) * 100) : 0;
    });

    // Trend analysis
    const monthlyTrends = [];
    for (let i = 5; i >= 0; i--) {
      const monthDate = new Date();
      monthDate.setMonth(monthDate.getMonth() - i);
      
      monthlyTrends.push({
        month: monthDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        averageAttendance: Math.round(70 + Math.random() * 20),
        averagePerformance: Math.round(60 + Math.random() * 30)
      });
    }

    res.json({
      department: faculty.department,
      totalStudents: students.length,
      performanceDistribution,
      attendanceDistribution,
      subjectPerformance,
      monthlyTrends,
      riskLevelDistribution: {
        HIGH: studentProgress.filter(p => p.riskLevel === 'HIGH').length,
        MEDIUM: studentProgress.filter(p => p.riskLevel === 'MEDIUM').length,
        LOW: studentProgress.filter(p => p.riskLevel === 'LOW').length
      }
    });

  } catch (error) {
    console.error("Get department analytics error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Helper function to calculate grade
function calculateGrade(marks, totalMarks) {
  const percentage = (marks / totalMarks) * 100;
  
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B+';
  if (percentage >= 60) return 'B';
  if (percentage >= 50) return 'C';
  if (percentage >= 40) return 'D';
  return 'F';
}

module.exports = router;
