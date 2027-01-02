const POLL_INTERVAL_MS = 2000;
const QUEUE_KEY = 'kb:command-manager:channelActions';

// The name becomes part of a table name, which cannot be passed as a query parameter
const CHANNEL_NAME_PATTERN = /^[a-z0-9_]{1,25}$/;

const createLogTable = async (kb, channel) => {
  if (!CHANNEL_NAME_PATTERN.test(channel)) throw new Error('invalid channel name');

  await kb.sqlClient.query(`
    CREATE TABLE IF NOT EXISTS \`logs_${channel}\` (
      ID INT(11) NOT NULL AUTO_INCREMENT,
      username VARCHAR(255) NULL DEFAULT NULL COLLATE 'utf8mb4_general_ci',
      message LONGTEXT NULL DEFAULT NULL COLLATE 'utf8mb4_general_ci',
      date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (ID) USING BTREE,
      FULLTEXT INDEX message (message)
    )
    COLLATE='utf8mb4_general_ci'
    ENGINE=InnoDB
    ROW_FORMAT=COMPRESSED`);
};

const actions = {
  join: async (kb, { channel }) => {
    await kb.tmiClient.consumer.join(channel);
    await kb.tmiClient.sender.say(
      channel,
      'I have successfully joined this channel MrDestructoid'
    );
    await createLogTable(kb, channel);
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
 * For join and part the website updates the channel's active flag itself, so a failed one is
 * fixed by the next bot restart.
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
