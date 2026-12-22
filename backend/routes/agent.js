import express from "express";
import { GoogleGenAI } from "@google/genai";
import Job from "../models/Job.js";
import Student from "../models/Student.js";
import Interview from "../models/Interview.js";
import { runAgent } from "../utils/agent.js";
import { checkEligibility } from "../utils/eligibilityChecker.js";
import { rankStudentsForJob } from "../utils/matchingEngine.js";
import { withBookingLock, bookSlot } from "../utils/booking.js";
import { sendInterviewReminders } from "../utils/notifications.js";

const router = express.Router();
const canAttend = (s, job) => s.placementStatus !== "placed" && checkEligibility(s, job).eligible;

router.post("/plan", async (req, res) => {
  const { jobId, room, panelists = [], durationMinutes = 30, windowStart, windowEnd, count = 5 } = req.body;
  const job = await Job.findById(jobId);
  if (!job || job.status !== "open") return res.status(400).json({ error: "Choose an approved, open job" });
  if (!room || !(Date.parse(windowEnd) > Date.parse(windowStart)) || !(durationMinutes > 0) || !(count > 0 && count <= 10)) {
    return res.status(400).json({ error: "Check room, time window, duration and count (1-10)" });
  }
  const existing = await Interview.find();
  const booked = new Set(existing.filter((i) => String(i.jobId) === jobId).map((i) => String(i.studentId)));
  const students = (await Student.find()).filter((s) => canAttend(s, job) && !booked.has(String(s._id)));
  // Only ids, names and scores are sent to the model: no emails or roll numbers.
  const candidates = rankStudentsForJob(students, job).map((c) => ({
    studentId: String(c.studentId), studentName: c.studentName, matchPercent: c.matchPercent }));
  res.json(await runAgent({
    ai: new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }),
    goal: `Plan interviews for ${job.role} at ${job.companyName}.`,
    candidates, existing,
    settings: { jobId, room, panelists, durationMinutes, windowStart, windowEnd, count }
  }));
});

// Runs only after the officer approves; every rule is checked again.
router.post("/approve", async (req, res) => {
  const plan = Array.isArray(req.body.plan) ? req.body.plan.slice(0, 10) : [];
  const results = [];
  await withBookingLock(async () => {
    for (const slot of plan) {
      try {
        const job = await Job.findById(slot.jobId);
        const student = await Student.findById(slot.studentId);
        if (job?.status !== "open" || !student || !canAttend(student, job)) throw new Error("No longer eligible");
        if (await Interview.exists({ jobId: job._id, studentId: student._id })) throw new Error("Already scheduled");
        const { room, panelists, startTime, durationMinutes } = slot;
        const interview = await bookSlot({ jobId: job._id, studentId: student._id, studentName: student.name,
          room, panelists, startTime, durationMinutes });
        const sent = await sendInterviewReminders({ ...interview.toObject(), studentEmail: student.email });
        results.push({ studentName: student.name, booked: true, emailsFailed: sent.filter((s) => s.channel !== "email").length });
      } catch (error) {
        results.push({ studentName: slot.studentName, booked: false, error: error.message });
      }
    }
  });
  res.json({ results });
});

export default router;