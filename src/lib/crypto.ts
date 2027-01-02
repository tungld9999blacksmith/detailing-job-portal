import "server-only";
import {
  createCipheriv, createDecipheriv, createHash, createHmac, randomBytes,
} from "node:crypto";

function requireKey(name: "ENCRYPTION_KEY" | "OTP_HMAC_SECRET") {
  const key = Buffer.from(process.env[name] ?? "", "base64");
  if (key.length !== 32) throw new Error(`${name} must be 32 bytes in base64`);
  return key;
}

export function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

// A 6-digit code is easy to brute force from a plain hash, so use a keyed hash
export function hashOtp(email: string, code: string) {
  return createHmac("sha256", requireKey("OTP_HMAC_SECRET"))
    .update(`${email}:${code}`)
    .digest("hex");
}

export function encrypt(plaintext: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", requireKey("ENCRYPTION_KEY"), iv);
  const data = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64");
}

export function decrypt(ciphertext: string) {
  const raw = Buffer.from(ciphertext, "base64");
  const decipher = createDecipheriv(
    "aes-256-gcm", requireKey("ENCRYPTION_KEY"), raw.subarray(0, 12),
    { authTagLength: 16 },
  );
  decipher.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([
    decipher.update(raw.subarray(28)), decipher.final(),
  ]).toString("utf8");
}