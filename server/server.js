require("dotenv").config();
const express = require("express");
const cors    = require("cors");
const path    = require("path");

const connectDB        = require("./config/db");
const authRoutes       = require("./routes/auth");
const adminRoutes      = require("./routes/adminRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");
const facultyRoutes    = require("./routes/facultyRoutes");
const feesRoutes       = require("./routes/feesRoutes");
const noticeRoutes     = require("./routes/noticeRoutes");
const resultRoutes     = require("./routes/resultRoutes");
const statsRoutes      = require("./routes/stats");
const studentRoutes    = require("./routes/studentRoutes");
const aiRoutes         = require("./routes/ai");
const blockchainRoutes  = require("./routes/blockchain");

const app  = express();
const PORT = process.env.PORT || 5000;

connectDB();

app.use(cors({
  origin: process.env.CLIENT_ORIGIN || "http://localhost:3000",
  credentials: true,
}));
app.use(express.json());

app.use("/api/auth",       authRoutes);
app.use("/api/admin",      adminRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/faculty",    facultyRoutes);
app.use("/api/fees",       feesRoutes);          // ← only once
app.use("/api/notices",    noticeRoutes);
app.use("/api/results",    resultRoutes);
app.use("/api/stats",      statsRoutes);
app.use("/api/students",   studentRoutes);
app.use("/api/ai",         aiRoutes);
app.use("/api/blockchain", blockchainRoutes);
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/test", (req, res) => {
  res.json({ status: "ok", message: "Secure ERP API is running" });
});

app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

app.listen(PORT, () => {
  console.log(`Secure ERP server running on port ${PORT}`);
});