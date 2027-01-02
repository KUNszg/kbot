import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { ChannelModel } from '@/lib/models/Channel';
import { getTwitchLogin } from '@/lib/twitch';

// The channel always comes from the session, so users can only manage the bot on their own channel
async function handleRequest(changeMembership: (userId: string) => Promise<void>) {
  try {
    const session = await auth();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;

    if (!(await ChannelModel.acquireCooldown(userId))) {
      return NextResponse.json(
        { error: 'Please wait a few seconds before trying again.' },
        { status: 429 }
      );
    }

    await changeMembership(userId);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error changing bot channel membership:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST() {
  return handleRequest(async userId => {
    const joinedChannels = await ChannelModel.findJoinedChannels(userId);
    if (joinedChannels.length) return;

    await ChannelModel.join(userId, await getTwitchLogin(userId));
  });
}

export async function DELETE() {
  return handleRequest(async userId => {
    const joinedChannels = await ChannelModel.findJoinedChannels(userId);
    if (!joinedChannels.length) return;

    await ChannelModel.part(userId, joinedChannels);
  });
}
