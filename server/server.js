require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const connectDB = require("./config/db");
const authRoutes = require("./routes/auth");
const adminRoutes = require("./routes/adminRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");
const facultyRoutes = require("./routes/faculty");
const studentDocumentRoutes = require("./routes/studentDocuments");
const studentSectionRoutes = require("./routes/studentSection");
const noticeRoutes = require("./routes/noticeRoutes");
const feeRoutes = require("./routes/feesRoutes");
const studentRoutes = require("./routes/studentRoutes");
const resultRoutes = require("./routes/resultRoutes");
const statsRoutes = require("./routes/stats");
const aiRoutes = require("./routes/ai");
const blockchainRoutes = require("./routes/blockchain");
const accountsRoutes = require("./routes/accounts");
const paymentRoutes = require("./routes/payments");
const certificateRoutes = require("./routes/certificates");
const notificationRoutes = require("./routes/notifications");
const mfaRoutes = require("./routes/mfa");
const backupRoutes = require("./routes/backup");

// New enhanced routes
const documentVerificationRoutes = require("./routes/documentVerification");
const powerBIRoutes = require("./routes/powerBI");
const advancedChatbotRoutes = require("./routes/advancedChatbot");
const studentPerformanceRoutes = require("./routes/studentPerformance");

const app  = express();
const PORT = process.env.PORT || 5000;

connectDB();

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

// Rate limiting - increased to handle normal application usage
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per windowMs (increased from 100)
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

// Stricter rate limiting for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // limit each IP to 200 auth requests per windowMs (increased from 50)
  message: 'Too many authentication attempts, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/auth', authLimiter);

app.use(cors({
  origin: process.env.CLIENT_ORIGIN || "http://localhost:3000",
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/faculty", facultyRoutes);
app.use("/api/student-documents", studentDocumentRoutes);
app.use("/api/student-section", studentSectionRoutes);
app.use("/api/fees", feeRoutes);
app.use("/api/notices", noticeRoutes);
app.use("/api/results", resultRoutes);
app.use("/api/stats", statsRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/blockchain", blockchainRoutes);
app.use("/api/accounts", accountsRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/certificates", certificateRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/mfa", mfaRoutes);
app.use("/api/backup", backupRoutes);

// New enhanced API routes
app.use("/api/documents", documentVerificationRoutes);
app.use("/api/powerbi", powerBIRoutes);
app.use("/api/chatbot", advancedChatbotRoutes);
app.use("/api/performance", studentPerformanceRoutes);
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