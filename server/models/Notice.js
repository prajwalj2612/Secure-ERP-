const mongoose = require("mongoose");

const NoticeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    date: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Notice", NoticeSchema);
