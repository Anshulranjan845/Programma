import { createHash } from "crypto";

function getDeviceFingerprint(req) {
  const userAgent = req.headers["user-agent"] || "";
  const ip = req.ip || "";
  const accept = req.headers["accept"] || "";

  const raw = `${userAgent}|${ip}|${accept}`;

  return createHash("sha256").update(raw).digest("hex").slice(0, 16);
}

export default getDeviceFingerprint;
