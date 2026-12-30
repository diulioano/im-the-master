const INVITE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function toHex(bytes: Uint8Array): string {
  let out = "";
  for (const b of bytes) out += b.toString(16).padStart(2, "0");
  return out;
}

export function randomToken(byteLen = 32): string {
  const bytes = new Uint8Array(byteLen);
  crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}

export function randomId(prefix = "p_"): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return `${prefix}${toHex(bytes)}`;
}

export function randomInviteCode(len = 10): string {
  const alphaLen = INVITE_ALPHABET.length;
  const maxValid = 256 - (256 % alphaLen);
  const buf = new Uint8Array(len * 2);
  let out = "";

  while (out.length < len) {
    crypto.getRandomValues(buf);
    for (const byte of buf) {
      if (byte >= maxValid) continue;
      out += INVITE_ALPHABET.charAt(byte % alphaLen);
      if (out.length === len) break;
    }
  }
  return out;
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return toHex(new Uint8Array(digest));
}
