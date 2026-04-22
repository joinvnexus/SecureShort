import { Redis } from "@upstash/redis";
import { z } from "zod";

import type { LinkRecord } from "./types";
import { linkKey } from "./keys";

function getRedisEnv() {
  // Vercel KV (Upstash under the hood) commonly exposes KV_REST_API_URL/TOKEN.
  // Upstash Redis uses UPSTASH_REDIS_REST_URL/TOKEN.
  const url =
    process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL ?? "";
  const token =
    process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN ?? "";

  return { url, token };
}

const redisSingleton = globalThis as unknown as {
  __redis?: Redis;
};

export function getRedis() {
  if (redisSingleton.__redis) return redisSingleton.__redis;

  const { url, token } = getRedisEnv();
  if (!url || !token) {
    throw new Error(
      "Missing Redis env. Set KV_REST_API_URL + KV_REST_API_TOKEN (Vercel KV) or UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN.",
    );
  }

  redisSingleton.__redis = new Redis({ url, token });
  return redisSingleton.__redis;
}

const LinkRecordSchema = z.object({
  code: z.string().min(3).max(32),
  url: z.string().min(1).max(2048),
  createdAt: z.string(),
  disabledAt: z.string().optional(),
  expiresAt: z.string().optional(),
  maxClicks: z.number().int().positive().optional(),
});

export async function getLink(code: string): Promise<LinkRecord | null> {
  const redis = getRedis();
  const raw = await redis.get(linkKey(code));
  if (!raw) return null;
  return LinkRecordSchema.parse(raw);
}

export async function putLink(record: LinkRecord) {
  const redis = getRedis();
  await redis.set(linkKey(record.code), record);
}

