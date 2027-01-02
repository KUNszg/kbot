import getServiceConnector from './serviceConnectorBridge';

const ACTION_QUEUE_KEY = 'kb:command-manager:channelActions';

type ChannelAction =
  | { action: 'join' | 'part'; channel: string }
  | { action: 'say'; channel: string; message: string };

/** Queues an action for the bot, which runs it within a few seconds. Returns false on failure. */
export async function queueChannelAction(channelAction: ChannelAction): Promise<boolean> {
  const { redisClient } = await getServiceConnector();
  const queueLength = await redisClient.sendCommand([
    'RPUSH',
    ACTION_QUEUE_KEY,
    JSON.stringify(channelAction)
  ]);
  return queueLength !== null;
}
