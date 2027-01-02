import { NextRequest, NextResponse } from 'next/server';
import getServiceConnector from './serviceConnectorBridge';

const WINDOW_SECONDS = 60;
const MAX_REQUESTS = 100;

/** Returns a 429 response when the client exceeded the limit for this route, otherwise null. */
export async function rateLimit(
  request: NextRequest,
  routeName: string
): Promise<NextResponse | null> {
  const { redisClient } = await getServiceConnector();

  // The last entry is added by our own proxy, earlier ones can be forged by the client
  const ip = request.headers.get('x-forwarded-for')?.split(',').pop()?.trim() || 'unknown';
  const key = `kb:website:rateLimit:${routeName}:${ip}`;

  await redisClient.sendCommand(['SET', key, '0', 'NX', 'EX', String(WINDOW_SECONDS)]);
  const requestCount = Number(await redisClient.sendCommand(['INCR', key]));

  if (requestCount === 1) {
    // Covers a key that expired between the two commands and was recreated without a TTL
    await redisClient.sendCommand(['EXPIRE', key, String(WINDOW_SECONDS)]);
  }

  if (requestCount <= MAX_REQUESTS) return null;

  return NextResponse.json(
    { status: 429, message: 'too many requests' },
    { status: 429, headers: { 'Retry-After': String(WINDOW_SECONDS) } }
  );
}
