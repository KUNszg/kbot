import { NextRequest, NextResponse } from 'next/server';
import { rateLimit } from '@/lib/rateLimit';
import getServiceConnector from '@/lib/serviceConnectorBridge';

// An empty search returns the first channels alphabetically
const SEARCH_PATTERN = /^[a-z0-9_]{0,25}$/;

export async function GET(request: NextRequest) {
  try {
    const search = request.nextUrl.searchParams.get('search')?.toLowerCase() ?? '';
    if (!SEARCH_PATTERN.test(search)) return NextResponse.json([]);

    const limited = await rateLimit(request, 'channelSuggestions');
    if (limited) return limited;

    const { sqlClient } = await getServiceConnector();
    // Names that start with the search come first
    const rows = await sqlClient.query<{ channel: string }[]>(
      `SELECT channel
       FROM kbot_website.channels_logger
       WHERE status = 'enabled'
         AND emotesUpdate IS NOT NULL
         AND LOCATE(?, channel) > 0
       GROUP BY channel
       ORDER BY LOCATE(?, channel) > 1, channel
       LIMIT 5`,
      [search, search]
    );

    return NextResponse.json(rows.map(row => row.channel));
  } catch (error) {
    console.error('Error fetching channel suggestions:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
