const mongoose = require("mongoose");

const emailValidator = {
  validator: (value) => /^\S+@\S+\.\S+$/.test(value),
  message: "Please provide a valid email address",
};

const TeacherSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, unique: true, lowercase: true, validate: emailValidator },
    department: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    experience: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Teacher", TeacherSchema);
