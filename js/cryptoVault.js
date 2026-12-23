/**
 * Client-Side AES-256-GCM Vault (Web Crypto API)
 * ----------------------------------------------
 * Decrypts ENCRYPTED_DATA strictly in browser memory when the user provides
 * the unlock passphrase. Zero plaintext stats, quotes, or notes are stored
 * in the site bundle or persisted to localStorage.
 */

function b64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

/**
 * Decrypts an { alg, iter, salt, iv, ct } envelope produced by AES-256-GCM +
 * PBKDF2-SHA256. Throws if the passphrase is wrong or data is tampered with.
 */
export async function decryptVault(envelope, passphrase) {
  if (!envelope || !envelope.salt || !envelope.iv || !envelope.ct) {
    throw new Error("Encrypted payload is malformed.");
  }
  if (!passphrase || !String(passphrase).length) {
    throw new Error("Please enter the unlock password.");
  }

  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(String(passphrase)),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  const key = await crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: b64ToBytes(envelope.salt),
      iterations: Number(envelope.iter || 200000),
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"]
  );

  const plaintextBuf = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: b64ToBytes(envelope.iv),
    },
    key,
    b64ToBytes(envelope.ct)
  );

  const jsonText = new TextDecoder().decode(plaintextBuf);
  return JSON.parse(jsonText);
}
