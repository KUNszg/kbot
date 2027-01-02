import { NextRequest, NextResponse } from 'next/server';
import { rateLimit } from '@/lib/rateLimit';
import getServiceConnector from '@/lib/serviceConnectorBridge';

interface UserRow {
  userId: string | number;
  username: string;
  color: string | null;
  added: string | Date;
}

const errorResponse = (status: number, message: string) =>
  NextResponse.json({ status, message }, { status });

export async function GET(request: NextRequest) {
  try {
    const limited = await rateLimit(request, 'user');
    if (limited) return limited;

    const getParam = (name: string) =>
      request.headers.get(name) || request.nextUrl.searchParams.get(name);

    const username = getParam('username');
    let userId = getParam('userid');

    if (!username && !userId) return errorResponse(400, 'bad request');

    const { sqlClient } = await getServiceConnector();

    if (username) {
      const matches = await sqlClient.query<UserRow[]>(
        'SELECT userId FROM kbot_website.user_list WHERE username = ? LIMIT 1',
        [username.toLowerCase()]
      );
      if (!matches.length) return errorResponse(404, 'user not found');
      userId = String(matches[0].userId);
    }

    const history = await sqlClient.query<UserRow[]>(
      'SELECT username, color, added FROM kbot_website.user_list WHERE userId = ? ORDER BY added',
      [userId]
    );
    if (!history.length) return errorResponse(404, 'user not found');

    const optOuts = await sqlClient.query(
      'SELECT userId FROM kbot_website.optout WHERE command = ? AND userId = ? LIMIT 1',
      ['namechange', userId]
    );
    if (optOuts.length) {
      return errorResponse(403, 'user has opted out from being searched by this endpoint');
    }

    return NextResponse.json({
      status: 200,
      userid: userId,
      currentUsername: history[history.length - 1].username,
      nameHistory: history.map(({ username, color, added }) => ({
        username,
        color,
        foundUTC: added,
        foundTimestamp: new Date(added).getTime()
      }))
    });
  } catch (error) {
    console.error('Error fetching user name history:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
