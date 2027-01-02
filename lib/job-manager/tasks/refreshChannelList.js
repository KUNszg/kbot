const refreshChannelList = async kb => {
  const channels = await kb.sqlClient.query(
    'SELECT channel FROM channels WHERE active = 1'
  );
  const channelsLogger = await kb.sqlClient.query(`SELECT * FROM channels_logger`);

  if (!channels) {
    throw new Error("MySql connection error: query on table 'channels' returned no data");
  }

  await kb.redisClient.set(
    'kb:global:channel-list',
    channels.map(channel => channel.channel),
    1e8
  );

  await kb.redisClient.set(
    'kb:global:channel-logger-list',
    channelsLogger.filter(channel => channel.active).map(channel => channel.channel),
    1e8
  );

  // Includes inactive channels, so that the chat logger can skip them
  await kb.redisClient.set(
    'kb:global:channel-logger-list:detail',
    channelsLogger,
    1e8
  );
};

module.exports = refreshChannelList;
