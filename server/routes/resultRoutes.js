const express = require("express");

const Result = require("../models/Result");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const results = await Result.find().sort({ createdAt: -1 });
    res.json(results);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch results" });
  }
});

router.get("/student-name/:name", async (req, res) => {
  try {
    const results = await Result.find({ studentName: req.params.name }).sort({ createdAt: -1 });
    res.json(results);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch student results" });
  }
});

router.post("/", async (req, res) => {
  try {
    const result = await Result.create(req.body);
    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ message: "Failed to save result", error: error.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const result = await Result.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!result) {
      return res.status(404).json({ message: "Result not found" });
    }

    res.json(result);
  } catch (error) {
    res.status(400).json({ message: "Failed to update result", error: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const result = await Result.findByIdAndDelete(req.params.id);

    if (!result) {
      return res.status(404).json({ message: "Result not found" });
    }

    res.json({ message: "Result deleted" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete result" });
  }
});

module.exports = router;
