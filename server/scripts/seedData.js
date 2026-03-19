const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const connectDB = require("../config/db");
const Attendance = require("../models/Attendance");
const Fees = require("../models/Fees");
const Notice = require("../models/Notice");
const Result = require("../models/Result");
const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const User = require("../models/User");
const { buildStudentInsights } = require("../utils/analytics");

const branches = [
  "Computer Engineering",
  "Information Technology",
  "Electronics",
  "Mechanical",
  "Civil",
  "Data Science",
];

const firstNames = [
  "Aarav", "Vivaan", "Aditya", "Arjun", "Krishna", "Ishaan", "Rohan", "Karan", "Neel", "Rahul",
  "Priya", "Ananya", "Kavya", "Isha", "Sneha", "Pooja", "Aditi", "Riya", "Meera", "Diya",
];

const lastNames = [
  "Sharma", "Patel", "Gupta", "Yadav", "Joshi", "Nair", "Reddy", "Verma", "Kumar", "Singh",
  "Mehta", "Desai", "Kulkarni", "Mishra", "Agarwal", "Chopra", "Patil", "Naidu", "Saxena", "Jain",
];

const facultyNames = [
  "Dr. Mehul Shah",
  "Prof. Rakesh Patil",
  "Dr. Nisha Rao",
  "Prof. Amit Joshi",
  "Dr. Poonam Sharma",
  "Prof. Harsh Desai",
  "Dr. Lata Reddy",
  "Prof. Kiran Nair",
  "Dr. Deepak Verma",
  "Prof. Sanya Gupta",
  "Dr. Vivek Jain",
  "Prof. Ritu Kulkarni",
];

const subjectsByBranch = {
  "Computer Engineering": ["DSA", "DBMS", "OS", "CN"],
  "Information Technology": ["Web Tech", "Cloud", "Java", "Cyber Security"],
  Electronics: ["Digital Systems", "VLSI", "Signals", "Embedded"],
  Mechanical: ["Thermodynamics", "CAD", "Manufacturing", "Mechanics"],
  Civil: ["Surveying", "Structural Design", "Concrete Tech", "Geo Tech"],
  "Data Science": ["Python", "ML", "Statistics", "Big Data"],
};

const examNames = ["Unit Test 1", "Mid Semester", "Practical", "End Semester"];
const notices = [
  { title: "Semester Project Review", message: "Project review will begin next Monday. Carry progress reports and implementation updates." },
  { title: "Attendance Reminder", message: "Students below 75% attendance should meet their class mentors this week." },
  { title: "Exam Timetable Published", message: "The updated end semester timetable is now available on the notice board." },
  { title: "Library Access", message: "Extended evening access is available for final year students preparing for project work." },
  { title: "Placement Training", message: "Aptitude and communication training sessions start from next Wednesday." },
  { title: "Lab Maintenance", message: "Computer lab 3 will remain closed on Saturday due to system maintenance." },
];

function randomFrom(list, index) {
  return list[index % list.length];
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function gradeFromPercent(percent) {
  if (percent >= 90) return "A+";
  if (percent >= 80) return "A";
  if (percent >= 70) return "B+";
  if (percent >= 60) return "B";
  if (percent >= 50) return "C";
  if (percent >= 40) return "D";
  return "F";
}

function buildStudent(index) {
  const firstName = randomFrom(firstNames, index);
  const lastName = randomFrom(lastNames, index * 3);
  const branch = randomFrom(branches, index);
  const year = (index % 4) + 1;
  const division = String.fromCharCode(65 + (index % 3));
  const className = `BE Year ${year}`;

  let attendanceRate = 58 + ((index * 7) % 39);
  let averageMarks = 42 + ((index * 9) % 52);

  if (index % 8 === 0) {
    attendanceRate = 50 + (index % 8);
    averageMarks = 36 + (index % 10);
  }

  if (index % 9 === 0) {
    attendanceRate = 88 + (index % 7);
    averageMarks = 84 + (index % 10);
  }

  attendanceRate = clamp(attendanceRate, 48, 97);
  averageMarks = clamp(averageMarks, 35, 96);

  return {
    studentIdNo: `STU${String(index + 1).padStart(3, "0")}`,
    name: `${firstName} ${lastName}`,
    rollNo: `R${String(1001 + index)}`,
    className,
    division,
    branch,
    department: branch,
    year,
    attendanceRate,
    averageMarks,
    feeStatus: index % 8 === 0 || index % 7 === 0 ? "pending" : "cleared",
  };
}

function buildAttendanceRecords(students, teachers) {
  const records = [];

  students.forEach((student, studentIndex) => {
    const branchSubjects = subjectsByBranch[student.branch] || ["Core Subject"];
    const totalLectures = 12;
    const presentLectures = Math.round((student.attendanceRate / 100) * totalLectures);

    for (let lectureIndex = 0; lectureIndex < totalLectures; lectureIndex += 1) {
      const teacher = teachers[(studentIndex + lectureIndex) % teachers.length];
      records.push({
        studentId: student.studentIdNo,
        studentName: student.name,
        attendanceDate: `2026-02-${String((lectureIndex % 28) + 1).padStart(2, "0")}`,
        lectureName: branchSubjects[lectureIndex % branchSubjects.length],
        status: lectureIndex < presentLectures ? "Present" : "Absent",
        markedBy: teacher._id.toString(),
        markedByName: teacher.name,
      });
    }
  });

  return records;
}

function buildResultRecords(students) {
  const records = [];

  students.forEach((student, studentIndex) => {
    const branchSubjects = subjectsByBranch[student.branch] || ["Core Subject"];

    branchSubjects.forEach((subjectName, subjectIndex) => {
      const examName = examNames[subjectIndex % examNames.length];
      const percent = clamp(
        Math.round(student.averageMarks + ((studentIndex + subjectIndex) % 11) - 5),
        28,
        98
      );

      records.push({
        studentId: student.studentIdNo,
        studentName: student.name,
        rollNo: student.rollNo,
        className: student.className,
        branch: student.branch,
        subjectName,
        examName,
        marksObtained: percent,
        totalMarks: 100,
        grade: gradeFromPercent(percent),
        resultDate: "2026-03-01",
      });
    });
  });

  return records;
}

function buildFeeRecords(students) {
  return students.map((student, index) => ({
    studentId: student.studentIdNo,
    amount: student.feeStatus === "pending" ? 25000 + (index % 4) * 5000 : 0,
    status: student.feeStatus === "pending" ? "pending" : "paid",
  }));
}

function buildTeachers() {
  return facultyNames.map((name, index) => {
    const department = randomFrom(branches, index);
    const subjects = subjectsByBranch[department];

    return {
      name,
      email: `faculty${index + 1}@smartedu.edu`,
      department,
      subject: subjects[index % subjects.length],
      experience: 2 + (index % 12),
    };
  });
}

function buildUsers(students, teachers, passwordHash) {
  const users = [
    {
      name: "Admin User",
      email: "admin@smartedu.edu",
      password: passwordHash,
      role: "admin",
      department: "Administration",
    },
  ];

  teachers.forEach((teacher) => {
    users.push({
      name: teacher.name,
      email: teacher.email,
      password: passwordHash,
      role: "faculty",
      department: teacher.department,
    });
  });

  students.slice(0, 120).forEach((student, index) => {
    users.push({
      name: student.name,
      email: `student${index + 1}@smartedu.edu`,
      password: passwordHash,
      role: "student",
      department: student.branch,
    });
  });

  return users;
}

async function seed() {
  await connectDB();

  const passwordHash = await bcrypt.hash("Password@123", 10);
  const students = Array.from({ length: 120 }, (_, index) => buildStudent(index));
  const teachers = buildTeachers();
  const resultRecords = buildResultRecords(students);
  const feeRecords = buildFeeRecords(students);

  await Promise.all([
    Attendance.deleteMany({}),
    Fees.deleteMany({}),
    Notice.deleteMany({}),
    Result.deleteMany({}),
    Student.deleteMany({}),
    Teacher.deleteMany({}),
    User.deleteMany({}),
  ]);

  const insertedTeachers = await Teacher.insertMany(teachers);
  await Student.insertMany(students);
  await Result.insertMany(resultRecords);
  await Fees.insertMany(feeRecords);
  await Attendance.insertMany(buildAttendanceRecords(students, insertedTeachers));
  await Notice.insertMany(
    notices.map((notice, index) => ({
      ...notice,
      date: `2026-03-${String(index + 3).padStart(2, "0")}`,
    }))
  );
  await User.insertMany(buildUsers(students, insertedTeachers, passwordHash));

  const { summary } = buildStudentInsights(students);

  console.log("Seed complete");
  console.log(`Students: ${students.length}`);
  console.log(`Faculty: ${insertedTeachers.length}`);
  console.log(`Results: ${resultRecords.length}`);
  console.log(`Attendance: ${students.length * 12}`);
  console.log(`Fees: ${feeRecords.length}`);
  console.log(`Users: ${1 + insertedTeachers.length + students.length}`);
  console.log(
    `Risk summary -> High: ${summary.highRiskCount}, Medium: ${summary.mediumRiskCount}, Pending Fees: ${summary.pendingFeesCount}`
  );
}

seed()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
