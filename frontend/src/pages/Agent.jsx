import { useEffect, useState } from "react";
import { api } from "../api/client";

const FIELDS = ["minCgpa", "maxBacklogs", "eligibleBranches", "requiredSkills", "skillWeights", "graduationYear"];

export default function Agent() {
  const [jobs, setJobs] = useState([]);
  const [draft, setDraft] = useState({});
  const [form, setForm] = useState({ jobId: "", room: "", email: "", windowStart: "", windowEnd: "", count: 5 });
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () => api.getJobs().then(setJobs);
  useEffect(() => { load().catch((e) => setMessage(e.message)); }, []);

  async function run(work) {
    setBusy(true); setMessage("");
    try { await work(); } catch (e) { setMessage(e.message); }
    setBusy(false);
  }
  const text = (job) => draft[job._id] ?? JSON.stringify(Object.fromEntries(FIELDS.map((f) => [f, job[f]])),
    (k, v) => (k === "_id" ? undefined : v), 2);

  const approveJob = (job) => run(async () => {
    await api.approveJob(job._id, JSON.parse(text(job))); await load();
  });
  const plan = () => run(async () => {
    const { email, windowStart, windowEnd, count, ...rest } = form;
    setResult(await api.agentPlan({ ...rest, count: Number(count), panelists: email ? [{ name: "Panelist", email }] : [],
      windowStart: new Date(windowStart).toISOString(), windowEnd: new Date(windowEnd).toISOString() }));
  });
  const approvePlan = () => run(async () => {
    const { results } = await api.agentApprove(result.plan);
    setMessage(results.map((r) => `${r.studentName}: ${r.booked ? `booked, ${r.emailsFailed} email(s) failed` : r.error}`).join("; "));
    setResult(null);
  });
  const input = (key, label, type = "text") => (
    <label>{label} <input type={type} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></label>
  );

  return (
    <div>
      <h2>Review extracted criteria</h2>
      {jobs.filter((j) => j.status === "review").map((job) => (
        <div key={job._id}>
          <h3>{job.companyName}: {job.role}</h3>
          <textarea rows="12" cols="60" value={text(job)} onChange={(e) => setDraft({ ...draft, [job._id]: e.target.value })} />
          <br /><button disabled={busy} onClick={() => approveJob(job)}>Approve job</button>
        </div>
      ))}
      <h2>Interview planning agent</h2>
      <select value={form.jobId} onChange={(e) => { setForm({ ...form, jobId: e.target.value }); setResult(null); }}>
        <option value="">Select a job</option>
        {jobs.filter((j) => j.status === "open").map((j) => <option key={j._id} value={j._id}>{j.companyName}: {j.role}</option>)}
      </select>
      {input("room", "Room")} {input("email", "Panelist email", "email")}
      {input("windowStart", "From", "datetime-local")} {input("windowEnd", "To", "datetime-local")}
      {input("count", "Interviews", "number")}
      <button disabled={busy || !form.jobId || !form.windowStart || !form.windowEnd} onClick={plan}>{busy ? "Working..." : "Make plan"}</button>
      {result && (
        <div>
          <p>{result.summary}</p>
          <ul>{result.plan.map((s) => <li key={s.studentId}>{s.studentName}: {new Date(s.startTime).toLocaleString()}, {s.room}</li>)}</ul>
          <details><summary>Agent steps</summary><pre>{JSON.stringify(result.log, null, 2)}</pre></details>
          <button disabled={busy || !result.plan.length} onClick={approvePlan}>Approve, book and email</button>
        </div>
      )}
      <p>{message}</p>
    </div>
  );
}