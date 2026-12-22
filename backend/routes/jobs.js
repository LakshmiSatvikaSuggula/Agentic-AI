import express from "express";
import Job from "../models/Job.js";
import Student from "../models/Student.js";
import { analyzeJobDescription } from "../utils/geminiService.js";
import { checkEligibilityForAll } from "../utils/eligibilityChecker.js";
import { rankStudentsForJob } from "../utils/matchingEngine.js";

const router = express.Router();

router.get("/", async (req, res) => {
  res.json(await Job.find());
});

router.get("/:id", async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) return res.status(404).json({ error: "Job not found" });
  res.json(job);
});

router.post("/", async (req, res) => {
  try {
    const { companyName, role, description } = req.body;

    if (!companyName || !role || !description) {
      return res.status(400).json({
        error: "companyName, role, and description are required"
      });
    }

    // Analyze job description using Gemini AI
    const extracted = await analyzeJobDescription(description);

    // Save AI-extracted requirements to MongoDB
    const job = await Job.create({
      companyName,
      role,
      description,
      minCgpa: extracted.minCgpa,
      maxBacklogs: extracted.maxBacklogs,
      eligibleBranches: extracted.eligibleBranches,
      requiredSkills: extracted.requiredSkills,
      skillWeights: extracted.skillWeights,
      graduationYear: extracted.graduationYear,
      selectionProcess: extracted.selectionProcess,
      status: "review"
    });

    res.status(201).json({
      message: "Job created successfully using Gemini AI",
      job,
      aiAnalysis: extracted
    });

  } catch (error) {
    console.error("Job creation error:", error.message);

    res.status(500).json({
      error: "Failed to create job using Gemini AI"
    });
  }
});

router.get("/:id/eligibility", async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) return res.status(404).json({ error: "Job not found" });

  const students = await Student.find();
  const results = checkEligibilityForAll(students, job);

  res.json({
    jobId: job._id,
    role: job.role,
    companyName: job.companyName,
    totalStudents: students.length,
    eligibleCount: results.filter((r) => r.eligible).length,
    results
  });
});

router.get("/:id/matches", async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) return res.status(404).json({ error: "Job not found" });

  const students = await Student.find();
  const eligibility = checkEligibilityForAll(students, job);

  const eligibleStudents = students.filter((s) => s.placementStatus !== "placed" &&
    eligibility.find((e) => e.studentId.toString() === s._id.toString() && e.eligible)
  );

  const ranked = rankStudentsForJob(eligibleStudents, job);

  res.json({
    jobId: job._id,
    role: job.role,
    companyName: job.companyName,
    requiredSkills: job.requiredSkills,
    candidates: ranked
  });
});

// Officer corrects the AI output, then approves.
router.patch("/:id/approve", async (req, res) => {
  const fields = ["minCgpa", "maxBacklogs", "eligibleBranches", "requiredSkills", "skillWeights", "graduationYear"];
  const updates = Object.fromEntries(fields.filter((f) => f in req.body).map((f) => [f, req.body[f]]));
  const job = await Job.findByIdAndUpdate(req.params.id, { ...updates, status: "open" },
    { returnDocument: "after", runValidators: true });
  if (!job) return res.status(404).json({ error: "Job not found" });
  res.json(job);
});

export default router;