import "dotenv/config";
import express from "express";
import "express-async-errors";
import { login, requireAuth } from "./utils/auth.js";
import agentRoutes from "./routes/agent.js";
import cors from "cors";
import { connectDB } from "./config/db.js";

import studentRoutes from "./routes/students.js";
import jobRoutes from "./routes/jobs.js";
import interviewRoutes from "./routes/interviews.js";
import dashboardRoutes from "./routes/dashboard.js";
import jdRoutes from "./routes/jd.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "placement-agent-backend",
  });
});

app.post("/api/login", login);
app.use("/api", requireAuth);

app.use("/api/jd", jdRoutes);

app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error("Database connection error:", error.message);
    res.status(500).json({
      error: "Database connection failed",
    });
  }
});

app.use("/api/students", studentRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/interviews", interviewRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/agent", agentRoutes);

app.use((error, req, res, next) => {
  console.error(error.message);
  const status = error.status || (["CastError", "ValidationError"].includes(error.name) ? 400 : error.code === 11000 ? 409 : 500);
  res.status(status).json({ error: status === 500 ? "Something went wrong" : error.message, conflicts: error.conflicts });
});

const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV !== "production") {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

export default app;