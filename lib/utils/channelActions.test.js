const { processChannelActions } = require('./channelActions');

const createKb = queue => ({
  redisClient: { sendCommand: jest.fn(async () => queue.shift() || null) },
  sqlClient: { query: jest.fn(async () => {}) },
  tmiClient: {
    consumer: { join: jest.fn(async () => {}), part: jest.fn(async () => {}) },
    sender: { say: jest.fn(async () => {}) }
  }
});

describe('processChannelActions', () => {
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => jest.restoreAllMocks());

  test('joins a channel and announces it', async () => {
    const kb = createKb([JSON.stringify({ action: 'join', channel: 'foo' })]);
    await processChannelActions(kb);

    expect(kb.tmiClient.consumer.join).toHaveBeenCalledWith('foo');
    expect(kb.tmiClient.sender.say).toHaveBeenCalledWith(
      'foo',
      'I have successfully joined this channel MrDestructoid'
    );
    expect(kb.sqlClient.query).toHaveBeenCalledWith(
      expect.stringContaining('CREATE TABLE IF NOT EXISTS `logs_foo`')
    );
  });

  test('never puts an unsafe channel name into a table name', async () => {
    const kb = createKb([JSON.stringify({ action: 'join', channel: 'foo`; DROP' })]);
    await processChannelActions(kb);

    expect(kb.sqlClient.query).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledTimes(1);
  });

  test('parts a channel', async () => {
    const kb = createKb([JSON.stringify({ action: 'part', channel: 'foo' })]);
    await processChannelActions(kb);

    expect(kb.tmiClient.consumer.part).toHaveBeenCalledWith('foo');
  });

  test('sends a queued message', async () => {
    const kb = createKb([JSON.stringify({ action: 'say', channel: 'foo', message: 'hi' })]);
    await processChannelActions(kb);

    expect(kb.tmiClient.sender.say).toHaveBeenCalledWith('foo', 'hi');
  });

  test('skips invalid and failed actions without losing later ones', async () => {
    const kb = createKb([
      'not json',
      JSON.stringify({ action: 'constructor', channel: 'foo' }),
      JSON.stringify({ action: 'say', channel: 'foo' }),
      JSON.stringify({ action: 'join', channel: 'bad' }),
      JSON.stringify({ action: 'say', channel: 'foo', message: 'still works' })
    ]);
    kb.tmiClient.consumer.join.mockRejectedValueOnce(new Error('join failed'));
    await processChannelActions(kb);

    expect(console.error).toHaveBeenCalledTimes(4);
    expect(kb.tmiClient.sender.say.mock.calls).toEqual([['foo', 'still works']]);
  });
});
