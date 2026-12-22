import test from "node:test";
import assert from "node:assert";
import { checkEligibility } from "../utils/eligibilityChecker.js";
import { scoreStudentMatch } from "../utils/matchingEngine.js";
import { runAgent } from "../utils/agent.js";

test("missing CGPA fails a cutoff", () => assert.equal(checkEligibility({}, { minCgpa: 7 }).eligible, false));

test("duplicate skills count once", () =>
  assert.equal(scoreStudentMatch({ skills: ["DSA"] }, { requiredSkills: ["DSA", "Data Structures"] }).matchedSkills.length, 1));

test("agent rejects a clash and retries", async () => {
  const call = (studentId, startTime) => ({ name: "propose_slot", args: { studentId, startTime } });
  const turns = [[call("a", "2027-01-05T10:00:00Z")], [call("b", "2027-01-05T10:00:00Z")], [call("b", "2027-01-05T10:30:00Z")], []];
  const ai = { models: { generateContent: async () => ({ functionCalls: turns.shift(), candidates: [{ content: {} }], text: "done" }) } };
  const { plan, log } = await runAgent({ ai, goal: "", existing: [],
    candidates: [{ studentId: "a" }, { studentId: "b" }],
    settings: { room: "R1", panelists: [], durationMinutes: 30, count: 2,
      windowStart: "2027-01-05T10:00:00Z", windowEnd: "2027-01-05T12:00:00Z" } });
  assert.equal(plan.length, 2);
  assert.equal(log[1].error, "Clash");
});