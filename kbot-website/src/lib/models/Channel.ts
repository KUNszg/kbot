import getServiceConnector from '../serviceConnectorBridge';

const ACTION_QUEUE_KEY = 'kb:command-manager:channelActions';
const ACTION_COOLDOWN_SECONDS = 10;

// The name becomes part of a table name, which cannot be passed as a query parameter
const CHANNEL_NAME_PATTERN = /^[a-z0-9_]{1,25}$/;

export class ChannelModel {
  /** Limits how often a user can change the bot's membership. Also blocks parallel requests. */
  static async acquireCooldown(userId: string): Promise<boolean> {
    const { redisClient } = await getServiceConnector();
    const result = await redisClient.sendCommand([
      'SET',
      `kb:website:channelAction:${userId}`,
      '1',
      'NX',
      'EX',
      String(ACTION_COOLDOWN_SECONDS)
    ]);
    return result === 'OK';
  }

  static async findJoinedChannels(userId: string): Promise<string[]> {
    const { sqlClient } = await getServiceConnector();
    const rows = await sqlClient.query<{ channel: string }[]>(
      'SELECT channel FROM kbot.channels WHERE userId = ?',
      [userId]
    );
    return rows.map(row => row.channel);
  }

  /** Adds the channel to the bot and the chat logger, like the chat join command. */
  static async join(userId: string, channel: string): Promise<void> {
    if (!CHANNEL_NAME_PATTERN.test(channel)) throw new Error('Invalid channel name');

    const { sqlClient } = await getServiceConnector();

    await sqlClient.query(`
      CREATE TABLE IF NOT EXISTS kbot.\`logs_${channel}\` (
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

    const loggerRows = await sqlClient.query<unknown[]>(
      'SELECT userId FROM kbot.channels_logger WHERE userId = ?',
      [userId]
    );
    if (!loggerRows.length) {
      await sqlClient.query(
        'INSERT INTO kbot.channels_logger (channel, userId, added) VALUES (?, ?, CURRENT_TIMESTAMP)',
        [channel, userId]
      );
    }

    // Last, because this row is what marks the bot as joined
    await sqlClient.query(
      'INSERT INTO kbot.channels (channel, userId, added) VALUES (?, ?, CURRENT_TIMESTAMP)',
      [channel, userId]
    );

    await this.queueAction('join', channel);
  }

  /** Removes the bot and the chat logger. Logs collected so far are kept. */
  static async part(userId: string, channels: string[]): Promise<void> {
    const { sqlClient } = await getServiceConnector();

    await sqlClient.query('DELETE FROM kbot.channels_logger WHERE userId = ?', [userId]);
    await sqlClient.query('DELETE FROM kbot.channels WHERE userId = ?', [userId]);

    for (const channel of channels) {
      await this.queueAction('part', channel);
    }
  }

  private static async queueAction(action: 'join' | 'part', channel: string): Promise<void> {
    const { redisClient } = await getServiceConnector();
    const queueLength = await redisClient.sendCommand([
      'RPUSH',
      ACTION_QUEUE_KEY,
      JSON.stringify({ action, channel })
    ]);

    if (queueLength === null) {
      // The database is already updated, so the bot applies the change on its next restart
      console.error(`Failed to queue ${action} for channel ${channel}`);
    }
  }
}
