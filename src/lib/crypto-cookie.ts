import crypto from "node:crypto";

const PREFIX = "enc:v1:";
const IV_LENGTH = 12;
const TAG_LENGTH = 16;
const FLAG_UTF8 = 0x00;
const FLAG_BASE64URL = 0x01;

function getEncryptionKey(): Buffer {
  const secret = process.env.AUTH_ENCRYPTION_SECRET;
  if (!secret || secret.trim().length < 16) {
    throw new Error(
      "AUTH_ENCRYPTION_SECRET is missing or too short (minimum 16 characters)."
    );
  }
  return crypto.createHash("sha256").update(secret.trim()).digest();
}

export function encryptCookieValue(plain: string): string {
  const key = getEncryptionKey();
  const isBase64Prefixed = plain.startsWith("base64-");

  const payload = isBase64Prefixed
    ? Buffer.concat([
        Buffer.from([FLAG_BASE64URL]),
        Buffer.from(plain.slice(7), "base64url"),
      ])
    : Buffer.concat([Buffer.from([FLAG_UTF8]), Buffer.from(plain, "utf8")]);

  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(payload), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${PREFIX}${Buffer.concat([iv, authTag, encrypted]).toString("base64url")}`;
}

export function decryptCookieValue(stored: string): string | null {
  if (!stored.startsWith(PREFIX)) {
    return null;
  }

  try {
    const packed = Buffer.from(stored.slice(PREFIX.length), "base64url");
    if (packed.length < IV_LENGTH + TAG_LENGTH + 1) {
      return null;
    }

    const iv = packed.subarray(0, IV_LENGTH);
    const authTag = packed.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH);
    const ciphertext = packed.subarray(IV_LENGTH + TAG_LENGTH);

    const key = getEncryptionKey();
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]);
    if (decrypted.length < 1) {
      return null;
    }

    const flag = decrypted[0];
    const body = decrypted.subarray(1);
    if (flag === FLAG_BASE64URL) {
      return `base64-${body.toString("base64url")}`;
    }
    if (flag === FLAG_UTF8) {
      return body.toString("utf8");
    }
    return null;
  } catch {
    return null;
  }
}
