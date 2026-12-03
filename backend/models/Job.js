
import mongoose from "mongoose";

const jobSchema = new mongoose.Schema({
  companyName: { type: String, required: true },
  role: { type: String, required: true },
  description: { type: String, required: true },

  minCgpa: Number,
  maxBacklogs: Number,
  eligibleBranches: [String],
  requiredSkills: [String],

  // Importance assigned to each required skill by Gemini
  skillWeights: [
    {
      skill: { type: String, required: true },
      weight: { type: Number, min: 1, max: 5, required: true }
    }
  ],

  graduationYear: Number,
  selectionProcess: [String],

  status: { type: String, default: "open" },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model("Job", jobSchema);
