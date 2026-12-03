const keyAlgorithm = { name: 'ECDSA', namedCurve: 'P-256' };
const signatureAlgorithm = { name: 'ECDSA', hash: 'SHA-256' };
const encoder = new TextEncoder();

function signedContent({ from_id, to_id, ts, text }) {
  return encoder.encode(`${from_id}|${to_id}|${ts}|${text}`);
}

function encodeKey(buffer) {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function decodeKey(value) {
  return Uint8Array.from(atob(value.replaceAll('-', '+').replaceAll('_', '/')), (char) => char.charCodeAt(0));
}

async function loadKeys(storageKey) {
  let saved = localStorage.getItem(storageKey);
  if (!saved) {
    const keys = await crypto.subtle.generateKey(keyAlgorithm, true, ['sign', 'verify']);
    const privateKey = encodeKey(await crypto.subtle.exportKey('pkcs8', keys.privateKey));
    const pubkey = encodeKey(await crypto.subtle.exportKey('spki', keys.publicKey));
    saved = localStorage.getItem(storageKey);
    if (!saved) {
      saved = JSON.stringify({ privateKey, pubkey });
      localStorage.setItem(storageKey, saved);
    }
  }
  const { privateKey, pubkey } = JSON.parse(saved);
  const signingKey = await crypto.subtle.importKey('pkcs8', decodeKey(privateKey), keyAlgorithm, false, ['sign']);
  return { signingKey, pubkey };
}

export function getChatKeys(userId) {
  const storageKey = `joblink:chat-key:${userId}`;
  if (navigator.locks) return navigator.locks.request(storageKey, () => loadKeys(storageKey));
  return loadKeys(storageKey);
}

export function isChatTextValid(text) {
  return Boolean(text.trim()) && text.isWellFormed() && encoder.encode(text).byteLength <= 8192;
}

export async function signChatMessage(message, key) {
  const sig = await crypto.subtle.sign(signatureAlgorithm, key, signedContent(message));
  return { to_id: message.to_id, ts: message.ts, text: message.text, sig: encodeKey(sig) };
}

export async function verifyChatMessage(message, pubkey) {
  if (!pubkey || !globalThis.crypto?.subtle) return 'unverified';
  try {
    const key = await crypto.subtle.importKey('spki', decodeKey(pubkey), keyAlgorithm, false, ['verify']);
    const valid = await crypto.subtle.verify(signatureAlgorithm, key, decodeKey(message.sig), signedContent(message));
    return valid ? 'verified' : 'invalid';
  } catch {
    return 'invalid';
  }
}
