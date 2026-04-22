export function linkKey(code: string) {
  return `link:${code}`;
}

export function clicksKey(code: string) {
  return `clicks:${code}`;
}

export function clicksDayKey(code: string, yyyymmdd: string) {
  return `clicks:${code}:${yyyymmdd}`;
}

export function rateLimitKey(prefix: string, id: string) {
  return `ratelimit:${prefix}:${id}`;
}

