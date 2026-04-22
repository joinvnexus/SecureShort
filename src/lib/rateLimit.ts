import { Ratelimit } from "@upstash/ratelimit";

import { getRedis } from "./kv";

const singleton = globalThis as unknown as {
  __ratelimits?: Record<string, Ratelimit>;
};

function getStore() {
  singleton.__ratelimits ??= {};
  return singleton.__ratelimits;
}

export async function limitOrThrow(opts: {
  key: string;
  prefix: string;
  limit: number;
  windowSeconds: number;
}) {
  const store = getStore();
  const id = `${opts.prefix}:${opts.limit}:${opts.windowSeconds}`;
  store[id] ??= new Ratelimit({
    redis: getRedis(),
    limiter: Ratelimit.slidingWindow(opts.limit, `${opts.windowSeconds} s`),
    prefix: `rl:${opts.prefix}`,
  });

  const res = await store[id].limit(opts.key);
  return res;
}

