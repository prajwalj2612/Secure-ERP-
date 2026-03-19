const express = require("express");

const Teacher = require("../models/Teacher");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const faculty = await Teacher.find().sort({ createdAt: -1 });
    res.json(faculty);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch faculty" });
  }
});

router.post("/", async (req, res) => {
  try {
    const teacher = await Teacher.create(req.body);
    res.status(201).json(teacher);
  } catch (error) {
    res.status(400).json({ message: "Failed to create faculty record", error: error.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const teacher = await Teacher.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!teacher) {
      return res.status(404).json({ message: "Faculty member not found" });
    }

    res.json(teacher);
  } catch (error) {
    res.status(400).json({ message: "Failed to update faculty record", error: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const teacher = await Teacher.findByIdAndDelete(req.params.id);

    if (!teacher) {
      return res.status(404).json({ message: "Faculty member not found" });
    }

    res.json({ message: "Faculty member deleted" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete faculty record" });
  }
});

module.exports = router;
