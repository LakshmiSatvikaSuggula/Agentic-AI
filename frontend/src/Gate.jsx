import { useState } from "react";

export default function Gate({ children }) {
  const [ok, setOk] = useState(() => !!sessionStorage.getItem("token"));
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  if (ok) return children;

  async function submit(e) {
    e.preventDefault();
    const res = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }) });
    const data = await res.json();
    if (!res.ok) return setError(data.error);
    sessionStorage.setItem("token", data.token);
    setOk(true);
  }

  return (
    <form onSubmit={submit} className="content">
      <h2>Placement officer login</h2>
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" />
      <button>Log in</button>
      <p>{error}</p>
    </form>
  );
}