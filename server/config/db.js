const mongoose = require("mongoose");

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/secure_erp";

async function cleanupLegacyStudentIndexes() {
  const studentCollection = mongoose.connection.collection("students");
  const indexes = await studentCollection.indexes();
  const legacyEmailIndex = indexes.find((index) => index.name === "email_1");

  if (!legacyEmailIndex) {
    return;
  }

  await studentCollection.dropIndex("email_1");
  console.log("Dropped legacy students.email_1 index");
}

async function connectDB() {
  try {
    await mongoose.connect(MONGO_URI);
    await cleanupLegacyStudentIndexes();
    console.log("MongoDB connected");
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
  }
}

module.exports = connectDB;
