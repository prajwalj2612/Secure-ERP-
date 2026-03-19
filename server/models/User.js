const mongoose = require("mongoose");

const emailValidator = {
  validator: (value) => /^\S+@\S+\.\S+$/.test(value),
  message: "Please provide a valid email address",
};

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, validate: emailValidator },
  password: { type: String, required: true },
  role: { type: String, enum: ["admin", "faculty", "student"], required: true },
  department: String,
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("User", UserSchema);
