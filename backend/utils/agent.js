import { checkSlotConflicts } from "./scheduler.js";

const tools = [
  { name: "get_candidates", description: "Ranked eligible, unplaced students without an interview for this job.",
    parametersJsonSchema: { type: "object", properties: {} } },
  { name: "propose_slot", description: "Add one interview to the draft plan. Fails on a clash.",
    parametersJsonSchema: { type: "object", required: ["studentId", "startTime"], properties: {
      studentId: { type: "string" }, startTime: { type: "string", description: "ISO 8601 with timezone" } } } }
];

// The model decides what to try next; the code enforces the rules. Nothing is saved here.
export async function runAgent({ ai, goal, candidates, existing, settings, maxSteps = 15 }) {
  const { jobId, room, panelists, durationMinutes, windowStart, windowEnd, count } = settings;
  const plan = [];
  const log = [];

  function runTool(name, args = {}) {
    if (name === "get_candidates") return { candidates };
    if (name !== "propose_slot") return { error: "Unknown tool" };
    const student = candidates.find((c) => c.studentId === args.studentId);
    const start = Date.parse(args.startTime);
    if (!student) return { error: "Student is not in the candidate list" };
    if (plan.some((p) => p.studentId === args.studentId)) return { error: "Student already in plan" };
    if (plan.length >= count) return { error: "Plan is full" };
    if (!(start >= Date.parse(windowStart) && start + durationMinutes * 60000 <= Date.parse(windowEnd))) {
      return { error: "Slot is outside the time window" };
    }
    const slot = { jobId, studentId: student.studentId, studentName: student.studentName, room, panelists,
      durationMinutes, startTime: new Date(start).toISOString() };
    const { hasConflict, conflicts } = checkSlotConflicts([...existing, ...plan], slot);
    if (hasConflict) return { error: "Clash", details: conflicts.map((c) => c.detail) };
    plan.push(slot);
    return { ok: true };
  }

  const contents = [{ role: "user", parts: [{ text:
    `${goal}\nSchedule up to ${count} interviews of ${durationMinutes} minutes between ${windowStart} and ${windowEnd}. ` +
    `Take candidates in rank order. If a slot fails, try another time. When finished, summarise briefly, including anyone you could not fit.` }] }];

  for (let step = 0; step < maxSteps; step++) {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite", contents, config: { tools: [{ functionDeclarations: tools }] }
    });
    const calls = response.functionCalls || [];
    if (!calls.length) return { plan, log, summary: response.text || "" };
    contents.push(response.candidates[0].content);
    contents.push({ role: "user", parts: calls.map((call) => {
      const result = runTool(call.name, call.args);
      log.push({ tool: call.name, args: call.args, error: result.error });
      return { functionResponse: { id: call.id, name: call.name, response: result } };
    }) });
  }
  return { plan, log, summary: "Stopped at the step limit. Review the partial plan." };
}