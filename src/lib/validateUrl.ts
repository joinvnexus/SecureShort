const MAX_URL_LENGTH = 2048;

function isIpLiteral(hostname: string) {
  // IPv4 like 1.2.3.4 or IPv6 in URL.hostname without brackets in WHATWG URL.
  return (
    /^[0-9.]+$/.test(hostname) ||
    /^[0-9a-f:]+$/i.test(hostname) ||
    hostname.includes(":")
  );
}

function isPrivateIPv4(hostname: string) {
  const parts = hostname.split(".").map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n))) return false;
  const [a, b] = parts;
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  return false;
}

function isPrivateIPv6(hostname: string) {
  const h = hostname.toLowerCase();
  if (h === "::1") return true;
  if (h.startsWith("fc") || h.startsWith("fd")) return true; // fc00::/7
  if (h.startsWith("fe80:")) return true; // fe80::/10 (rough)
  return false;
}

export function validateDestinationUrl(input: string) {
  if (typeof input !== "string" || input.length === 0) {
    return { ok: false as const, error: "URL is required" };
  }
  if (input.length > MAX_URL_LENGTH) {
    return { ok: false as const, error: "URL too long" };
  }

  let u: URL;
  try {
    u = new URL(input);
  } catch {
    return { ok: false as const, error: "Invalid URL" };
  }

  if (u.protocol !== "http:" && u.protocol !== "https:") {
    return { ok: false as const, error: "Only http/https allowed" };
  }

  if (u.username || u.password) {
    return { ok: false as const, error: "Credentials in URL not allowed" };
  }

  const hostname = u.hostname.toLowerCase();
  if (hostname === "localhost" || hostname.endsWith(".localhost")) {
    return { ok: false as const, error: "Localhost not allowed" };
  }
  if (hostname.endsWith(".local")) {
    return { ok: false as const, error: "Local network domains not allowed" };
  }

  if (isIpLiteral(hostname)) {
    if (hostname.includes(".")) {
      if (isPrivateIPv4(hostname)) {
        return { ok: false as const, error: "Private IP destinations not allowed" };
      }
    } else if (isPrivateIPv6(hostname)) {
      return { ok: false as const, error: "Private IP destinations not allowed" };
    }
  }

  // Normalize: drop fragment (it is not sent to servers anyway).
  u.hash = "";

  return { ok: true as const, url: u.toString() };
}

