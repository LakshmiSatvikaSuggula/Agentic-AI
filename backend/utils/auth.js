import crypto from "crypto";

const sign = (v) => crypto.createHmac("sha256", process.env.AUTH_SECRET).update(v).digest("hex");
const same = (a, b) => crypto.timingSafeEqual(Buffer.from(sign(a)), Buffer.from(sign(b)));

export function login(req, res) {
  const { OFFICER_PASSWORD, AUTH_SECRET } = process.env;
  if (!OFFICER_PASSWORD || !AUTH_SECRET) return res.status(500).json({ error: "Login is not configured" });
  if (!same(String(req.body?.password ?? ""), OFFICER_PASSWORD)) {
    return res.status(401).json({ error: "Wrong password" });
  }
  const expires = String(Date.now() + 8 * 60 * 60 * 1000);
  res.json({ token: `${expires}.${sign(expires)}` });
}

export function requireAuth(req, res, next) {
  const [expires, mac] = (req.headers.authorization || "").replace("Bearer ", "").split(".");
  if (process.env.AUTH_SECRET && mac && Number(expires) > Date.now() && same(mac, sign(expires))) return next();
  res.status(401).json({ error: "Please log in" });
}