/* DexX-compatible route codecs. Ported from xk234/dexx/sw.js; route obfuscation is not encryption. */
(() => {
  const X = self.XKSW;
  const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  const SHUFFLE_BASE = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz~-";
  const random32 = seed => {
    let state = seed >>> 0;
    if (!state) state = 0x6d2b79f5;
    return () => { state ^= state << 13; state ^= state >>> 17; state ^= state << 5; return state >>> 0; };
  };
  const b64Bytes = value => {
    let b64 = String(value).replace(/-/g, "+").replace(/_/g, "/");
    b64 += "=".repeat((4 - b64.length % 4) % 4);
    const binary = atob(b64), bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  };
  const bytesB64 = bytes => {
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  };
  const checksum = bytes => {
    let hash = 0x811c9dc5;
    for (const byte of bytes) { hash ^= byte; hash = Math.imul(hash, 0x01000193) >>> 0; }
    return hash.toString(16).padStart(8, "0");
  };
  const transform = (chars, nonce, reverse = false) => {
    const mul = [5, 13, 17, 29], inv = [13, 5, 49, 53];
    if (!reverse) {
      for (let round = 0; round < 4; round++) for (let i = 0; i < chars.length; i++) {
        const shift = (((nonce >>> ((round * 5) % 24)) & 63) + Math.imul(i, 17 + round * 6) + round * 29) & 63;
        chars[i] = (chars[i] * mul[round] + shift) & 63;
      }
    } else {
      for (let round = 3; round >= 0; round--) for (let i = 0; i < chars.length; i++) {
        const shift = (((nonce >>> ((round * 5) % 24)) & 63) + Math.imul(i, 17 + round * 6) + round * 29) & 63;
        chars[i] = Math.imul((chars[i] - shift + 64) & 63, inv[round]) & 63;
      }
    }
  };
  const shuffle = (chars, nonce, reverse = false) => {
    const rand = random32((nonce ^ 0x9e3779b9) >>> 0), swaps = [];
    for (let i = chars.length - 1; i > 0; i--) swaps.push([i, rand() % (i + 1)]);
    const list = reverse ? swaps.reverse() : swaps;
    for (const [i, j] of list) [chars[i], chars[j]] = [chars[j], chars[i]];
  };
  const xor = (bytes, nonce) => {
    let state = (nonce ^ 0xa5c31e27) >>> 0;
    for (let i = 0; i < bytes.length; i++) {
      state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
      bytes[i] ^= state & 255;
    }
    return bytes;
  };
  const shuffleDict = nonce => {
    const chars = SHUFFLE_BASE.split(""), rand = random32((nonce ^ 0x9e3779b9) >>> 0);
    for (let i = chars.length - 1; i > 0; i--) { const j = rand() % (i + 1); [chars[i], chars[j]] = [chars[j], chars[i]]; }
    return chars.join("");
  };
  const unshuffleN3 = raw => {
    const m = /^_n3([0-9a-f]{8})_/i.exec(raw);
    if (!m) return null;
    const dict = shuffleDict(parseInt(m[1], 16) >>> 0), input = raw.slice(m[0].length);
    let out = "";
    for (let i = 0; i < input.length; i++) {
      if (input[i] === "%" && /^[0-9a-f]{2}$/i.test(input.slice(i + 1, i + 3))) { out += input.slice(i, i + 3); i += 2; continue; }
      const index = dict.indexOf(input[i]);
      out += index < 0 ? input[i] : SHUFFLE_BASE.charAt(((index - i) % SHUFFLE_BASE.length + SHUFFLE_BASE.length) % SHUFFLE_BASE.length);
    }
    return out;
  };
  X.decodeDexxRoute = rawValue => {
    const raw = String(rawValue || "");
    let m = /^~\.b\(([A-Za-z0-9_=-]+)\)$/i.exec(raw);
    if (m) return new TextDecoder("utf-8", {fatal:true}).decode(b64Bytes(m[1]));
    m = /^~\.h([0-9a-f]+)$/i.exec(raw);
    if (m) {
      if (m[1].length % 2) throw new Error("Invalid hex route length");
      const bytes = new Uint8Array(m[1].length / 2);
      for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(m[1].slice(i * 2, i * 2 + 2), 16);
      return new TextDecoder("utf-8", {fatal:true}).decode(bytes);
    }
    const n3 = unshuffleN3(raw);
    if (n3 !== null) return n3;
    if (/^(?:~n0|~u0)/i.test(raw)) return decodeURIComponent(raw.slice(3));
    if (raw.startsWith("~n1")) {
      const shuffled = raw.slice(3), alphabet = ALPHABET;
      let b64 = "";
      for (let i = 0; i < shuffled.length; i++) {
        const value = alphabet.indexOf(shuffled[i]);
        if (value < 0) throw new Error("Invalid legacy shuffled DexX route");
        b64 += alphabet[(((value - (i * 17 + 29)) * 13) % 64 + 64) % 64];
      }
      return new TextDecoder().decode(b64Bytes(b64));
    }
    m = /^~n2\.([0-9a-f]{8})\.([A-Za-z0-9_-]*)\.([0-9a-f]{8})$/i.exec(raw);
    if (m) {
      const nonce = parseInt(m[1], 16) >>> 0;
      const chars = Array.from(m[2], ch => ALPHABET.indexOf(ch));
      if (chars.some(v => v < 0)) throw new Error("Invalid shuffled route alphabet");
      transform(chars, nonce, true); shuffle(chars, nonce, true);
      const bytes = xor(b64Bytes(chars.map(v => ALPHABET[v]).join("")), nonce);
      if (checksum(bytes) !== m[3].toLowerCase()) throw new Error("DexX route checksum mismatch");
      return new TextDecoder("utf-8", {fatal:true}).decode(bytes);
    }
    // Unwrapped URL or a once-percent-encoded URL.
    try { return decodeURIComponent(raw); } catch (_) { return raw; }
  };
  X.decodeRouteLayers = value => {
    let current = String(value || "");
    for (let i = 0; i < 8; i++) {
      const next = X.decodeDexxRoute(current);
      if (!next || next === current) break;
      current = next;
    }
    return current;
  };
  X.encodeBase64Route = value => {
    const bytes = new TextEncoder().encode(String(value));
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return "~.b(" + btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "") + ")";
  };
})();
