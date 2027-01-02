import { NextRequest, NextResponse } from 'next/server';
import { rateLimit } from '@/lib/rateLimit';
import getServiceConnector from '@/lib/serviceConnectorBridge';

export async function GET(request: NextRequest) {
  try {
    const limited = await rateLimit(request, 'randomemote');
    if (limited) return limited;

    const { sqlClient } = await getServiceConnector();
    const emotes = await sqlClient.query<{ emote: string; url: string }[]>(
      `SELECT e.emote, e.url
       FROM kbot_website.emotes e
       JOIN (SELECT ID FROM kbot_website.emotes ORDER BY RAND() LIMIT 3) picked
         ON picked.ID = e.ID`
    );

    return NextResponse.json(emotes.map(({ emote, url }) => ({ emote, emoteUrl: url })));
  } catch (error) {
    console.error('Error fetching random emotes:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
