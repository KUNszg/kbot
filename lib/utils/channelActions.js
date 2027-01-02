const POLL_INTERVAL_MS = 2000;
const QUEUE_KEY = 'kb:command-manager:channelActions';

const actions = {
  join: async (kb, { channel }) => {
    await kb.tmiClient.consumer.join(channel);
    await kb.tmiClient.sender.say(
      channel,
      'I have successfully joined this channel MrDestructoid'
    );
  },
  part: async (kb, { channel }) => {
    await kb.tmiClient.consumer.part(channel);
    await kb.tmiClient.sender.say(channel, 'Parting the channel MrDestructoid 🔫');
  },
  say: async (kb, { channel, message }) => {
    if (!message) throw new Error('missing message');
    await kb.tmiClient.sender.say(channel, message);
  }
};

/**
 * Runs all channel actions queued by the website, oldest first.
 * For join and part the website updates the database itself, so a failed one is fixed by the
 * next bot restart.
 */
const processChannelActions = async kb => {
  let rawAction;

  while ((rawAction = await kb.redisClient.sendCommand(['LPOP', QUEUE_KEY]))) {
    try {
      const payload = JSON.parse(rawAction);
      const { action, channel } = payload;

      if (!Object.hasOwn(actions, action) || !channel) {
        throw new Error('invalid channel action');
      }

      await actions[action](kb, payload);
      console.log(`[ChannelActions] ${action} completed for ${channel}`);
    } catch (error) {
      console.error(`[ChannelActions] Failed to process ${rawAction}:`, error);
    }
  }
};

const startChannelActions = kb => {
  // Development bots must not take requests meant for the production bot
  if (process.env.MODE === 'development' || process.platform === 'win32') return;

  const poll = async () => {
    await processChannelActions(kb);
    setTimeout(poll, POLL_INTERVAL_MS);
  };

  poll();
};

module.exports = { startChannelActions, processChannelActions };
