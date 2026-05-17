import crypto from "crypto";

/**
 * Encrypts a string using AES-256-GCM
 * @param plainText - text to encrypt
 * @param secretKey - optional 32-byte secret key
 * @returns Base64 string containing IV + authTag + ciphertext
 */
export function encryptAESGCM(plainText: string, secretKey?: string): string {
  const key = crypto
    .createHash("sha256")
    .update(secretKey || process.env.AES_SECRET_KEY || "default_secret_key")
    .digest(); // 32 bytes

  const iv = crypto.randomBytes(12); // 12 bytes recommended for GCM
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

  const encrypted = Buffer.concat([
    cipher.update(plainText, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  // Combine iv + authTag + encrypted text
  const combined = Buffer.concat([iv, authTag, encrypted]);
  return combined.toString("base64");
}

/**
 * Decrypts a Base64 AES-256-GCM string
 * @param encryptedText - text to decrypt
 * @param secretKey - optional 32-byte secret key
 */
export function decryptAESGCM(
  encryptedText: string,
  secretKey?: string
): string {
  const key = crypto
    .createHash("sha256")
    .update(secretKey || process.env.AES_SECRET_KEY || "default_secret_key")
    .digest(); // 32 bytes

  const combined = Buffer.from(encryptedText, "base64");
  const iv = combined.slice(0, 12);
  const authTag = combined.slice(12, 28);
  const ciphertext = combined.slice(28);

  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}
