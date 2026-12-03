
import express from "express";
import { analyzeJobDescription } from "../utils/geminiService.js";

const router = express.Router();

router.post("/analyze", async (req, res) => {
  try {
    const { description } = req.body;

    if (!description || typeof description !== "string") {
      return res.status(400).json({
        error: "A valid job description is required."
      });
    }

    const cleanedDescription = description.trim();

    if (cleanedDescription.length < 30) {
      return res.status(400).json({
        error: "Job description must contain at least 30 characters."
      });
    }

    if (cleanedDescription.length > 12000) {
      return res.status(400).json({
        error: "Job description cannot exceed 12000 characters."
      });
    }

    const analysis = await analyzeJobDescription(cleanedDescription);

    return res.status(200).json({
      success: true,
      message: "Job description analyzed successfully using Gemini AI.",
      analysis
    });

  } catch (error) {
    console.error("JD Analysis Error:", error.message);

    return res.status(500).json({
      error: "Unable to analyze job description. Please try again."
    });
  }
});

export default router;
