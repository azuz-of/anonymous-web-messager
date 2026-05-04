/**
 * End-to-end encryption service using Web Crypto API.
 * Derives AES-GCM-256 keys from a room passphrase via PBKDF2.
 */

const PBKDF2_ITERATIONS = 100000;
const AES_KEY_LENGTH = 256;
const IV_LENGTH = 12;

function toBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Derive an AES-GCM-256 key from a passphrase and room code.
 * Room code is used as the PBKDF2 salt, binding the key to the room.
 */
export async function deriveRoomKey(passphrase, roomCode) {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: encoder.encode(roomCode),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: AES_KEY_LENGTH },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypt a plaintext message. Returns a JSON string with IV and ciphertext.
 */
export async function encryptMessage(plaintext, cryptoKey) {
  const encoder = new TextEncoder();
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    encoder.encode(plaintext)
  );

  return JSON.stringify({
    iv: toBase64(iv),
    ct: toBase64(ciphertext),
  });
}

/**
 * Decrypt a message payload. Returns plaintext string or null on failure.
 */
export async function decryptMessage(payload, cryptoKey) {
  try {
    const { iv, ct } = JSON.parse(payload);
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: fromBase64(iv) },
      cryptoKey,
      fromBase64(ct)
    );
    return new TextDecoder().decode(decrypted);
  } catch {
    return null;
  }
}

/**
 * Check if a string looks like an encrypted payload.
 * Used to distinguish encrypted messages from legacy plaintext.
 */
export function isEncryptedPayload(content) {
  try {
    const parsed = JSON.parse(content);
    return typeof parsed.iv === 'string' && typeof parsed.ct === 'string';
  } catch {
    return false;
  }
}

/**
 * Encrypt a binary blob (e.g. audio recording).
 * Returns a base64 string: IV (12 bytes) prepended to ciphertext, then base64.
 */
export async function encryptBlob(blob, cryptoKey) {
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  const data = await blob.arrayBuffer();
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    data
  );
  const combined = new Uint8Array(IV_LENGTH + ciphertext.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(ciphertext), IV_LENGTH);
  return toBase64(combined);
}

/**
 * Decrypt a binary blob from base64 (IV-prefixed).
 * Returns an ArrayBuffer or null on failure.
 */
export async function decryptBlob(base64Combined, cryptoKey) {
  try {
    const combined = fromBase64(base64Combined);
    const iv = combined.slice(0, IV_LENGTH);
    const ct = combined.slice(IV_LENGTH);
    return await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, cryptoKey, ct);
  } catch {
    return null;
  }
}

/**
 * Derive a human-comparable fingerprint from a passphrase + room code.
 * Returns an array of 6 four-digit groups for out-of-band verification.
 * Two participants with the same passphrase will see the same fingerprint.
 */
export async function deriveFingerprint(passphrase, roomCode) {
  const encoder = new TextEncoder();
  const input = encoder.encode(`fingerprint-v1:${roomCode}:${passphrase}`);
  const hash = await crypto.subtle.digest('SHA-256', input);
  const bytes = new Uint8Array(hash);
  const groups = [];
  for (let i = 0; i < 12; i += 2) {
    const num = (bytes[i] << 8) | bytes[i + 1];
    groups.push(String(num % 10000).padStart(4, '0'));
  }
  return groups;
}
