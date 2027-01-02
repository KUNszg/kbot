import { queueChannelAction } from '../channelActions';
import getServiceConnector from '../serviceConnectorBridge';

const ACTION_COOLDOWN_SECONDS = 10;

// The bot uses the name as part of a table name
const CHANNEL_NAME_PATTERN = /^[a-z0-9_]{1,25}$/;

// Views over kbot.channels and kbot.channels_logger, which this account cannot access directly
type ChannelView = 'bot_channels' | 'bot_channels_logger';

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
      'SELECT channel FROM kbot_website.bot_channels WHERE userId = ? AND active = 1',
      [userId]
    );
    return rows.map(row => row.channel);
  }

  /** Activates the channel for the bot and the chat logger. The bot creates the log table. */
  static async join(userId: string, channel: string): Promise<void> {
    if (!CHANNEL_NAME_PATTERN.test(channel)) throw new Error('Invalid channel name');

    await this.activate('bot_channels_logger', userId, channel);
    // Last, because this row is what marks the bot as joined
    await this.activate('bot_channels', userId, channel);

    await this.queueAction('join', channel);
  }

  /** Deactivates the channel for the bot and the chat logger. Logs collected so far are kept. */
  static async part(userId: string, channels: string[]): Promise<void> {
    const { sqlClient } = await getServiceConnector();

    for (const view of ['bot_channels_logger', 'bot_channels'] satisfies ChannelView[]) {
      await sqlClient.query(`UPDATE kbot_website.${view} SET active = 0 WHERE userId = ?`, [
        userId
      ]);
    }

    for (const channel of channels) {
      await this.queueAction('part', channel);
    }
  }

  /** Reuses the row from an earlier join, with the current name in case the user changed it. */
  private static async activate(
    view: ChannelView,
    userId: string,
    channel: string
  ): Promise<void> {
    const { sqlClient } = await getServiceConnector();
    const existingRows = await sqlClient.query<unknown[]>(
      `SELECT userId FROM kbot_website.${view} WHERE userId = ? LIMIT 1`,
      [userId]
    );

    await sqlClient.query(
      existingRows.length
        ? `UPDATE kbot_website.${view} SET channel = ?, active = 1 WHERE userId = ? LIMIT 1`
        : `INSERT INTO kbot_website.${view} (channel, userId, added) VALUES (?, ?, CURRENT_TIMESTAMP)`,
      [channel, userId]
    );
  }

  private static async queueAction(action: 'join' | 'part', channel: string): Promise<void> {
    if (!(await queueChannelAction({ action, channel }))) {
      // The database is already updated, so the bot applies the change on its next restart
      console.error(`Failed to queue ${action} for channel ${channel}`);
    }
  }
}
