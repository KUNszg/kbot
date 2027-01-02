import { createHmac, timingSafeEqual } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { queueChannelAction } from '@/lib/channelActions';
import { getGithubWebhookMessage } from '@/lib/githubWebhookMessage';
import getServiceConnector from '@/lib/serviceConnectorBridge';

const BOT_CHANNEL = 'ksyncbot';
const STAR_COOLDOWN_SECONDS = 30;

function isSignatureValid(body: string, signature: string | null, secret: string): boolean {
  if (!signature) return false;

  const expected = Buffer.from(
    `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`
  );
  const received = Buffer.from(signature);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

export async function POST(request: NextRequest) {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;

  if (!secret) {
    console.error('GITHUB_WEBHOOK_SECRET is not set, rejecting webhook');
    return NextResponse.json({ error: 'Webhook is not configured' }, { status: 503 });
  }

  const body = await request.text();
  const event = request.headers.get('x-github-event');

  if (!event || !isSignatureValid(body, request.headers.get('x-hub-signature-256'), secret)) {
    return NextResponse.json({ error: 'Failed to verify signature' }, { status: 400 });
  }

  try {
    const payload = JSON.parse(body);
    const message = getGithubWebhookMessage(event, payload);

    if (!message) return new Response('OK');

    if (event === 'star') {
      // Prevents spam from repeatedly starring and unstarring the repository
      const { redisClient } = await getServiceConnector();
      const key = `kb:website:githubWebhook:star:${payload.sender?.login}`;
      const acquired = await redisClient.sendCommand([
        'SET',
        key,
        '1',
        'NX',
        'EX',
        String(STAR_COOLDOWN_SECONDS)
      ]);
      if (acquired !== 'OK') return new Response('OK');
    }

    const queued = await queueChannelAction({
      action: 'say',
      channel: BOT_CHANNEL,
      message: message.replace(/\s+/g, ' ')
    });
    if (!queued) throw new Error('Failed to queue chat message');

    return new Response('OK');
  } catch (error) {
    console.error('Error handling GitHub webhook:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
