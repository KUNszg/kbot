/**
 * Resolves the current login of a Twitch user. The session only holds the display name, which can
 * be outdated or contain characters that are not valid in a channel name.
 */
export async function getTwitchLogin(userId: string): Promise<string> {
  const clientId = process.env.TWITCH_CLIENT_ID!;

  const tokenResponse = await fetch('https://id.twitch.tv/oauth2/token', {
    method: 'POST',
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: process.env.TWITCH_CLIENT_SECRET!,
      grant_type: 'client_credentials'
    }),
    signal: AbortSignal.timeout(10000)
  });
  if (!tokenResponse.ok) throw new Error(`Twitch token request failed: ${tokenResponse.status}`);
  const { access_token: accessToken } = await tokenResponse.json();

  const userResponse = await fetch(
    `https://api.twitch.tv/helix/users?id=${encodeURIComponent(userId)}`,
    {
      headers: { Authorization: `Bearer ${accessToken}`, 'Client-Id': clientId },
      signal: AbortSignal.timeout(10000)
    }
  );
  if (!userResponse.ok) throw new Error(`Twitch user request failed: ${userResponse.status}`);
  const { data } = await userResponse.json();

  const login = data?.[0]?.login;
  if (!login) throw new Error(`Twitch user ${userId} not found`);
  return login;
}
