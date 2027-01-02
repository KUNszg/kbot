export type NodeId =
  | 'twitch'
  | 'browser'
  | 'github'
  | 'bot'
  | 'filler'
  | 'website'
  | 'spotify'
  | 'redis'
  | 'rabbit'
  | 'mysql'
  | 'jobs'
  | 'logger'
  | 'updater'
  | 'providers';

export interface MapNode {
  label: string;
  caption: string;
  description: string;
  kind: 'external' | 'service' | 'store';
  x: number;
  y: number;
  /** Name used by /api/modules, for services that report a heartbeat */
  module?: string;
}

export const MAP_WIDTH = 1000;
export const MAP_HEIGHT = 540;
export const NODE_WIDTH = 184;
export const NODE_HEIGHT = 64;

export const NODES: Record<NodeId, MapNode> = {
  twitch: {
    label: 'Twitch',
    caption: 'chat and accounts',
    description: 'Where people talk to the bot, and who they log in with on the website.',
    kind: 'external',
    x: 97,
    y: 110
  },
  browser: {
    label: 'Your browser',
    caption: 'kunszg.com',
    description: 'The dashboard you are using right now.',
    kind: 'external',
    x: 97,
    y: 300
  },
  github: {
    label: 'GitHub',
    caption: 'repository events',
    description: 'Sends a signed webhook for pushes, issues, pull requests and stars.',
    kind: 'external',
    x: 97,
    y: 460
  },
  bot: {
    label: 'Bot',
    caption: 'commands',
    description: 'Reads chat, runs commands and sends every reply through the safety checks.',
    kind: 'service',
    x: 355,
    y: 110,
    module: 'kbot-backend'
  },
  filler: {
    label: 'Queue filler',
    caption: 'chat intake',
    description: 'Puts chat messages on a queue, so slow storage never blocks reading chat.',
    kind: 'service',
    x: 355,
    y: 225,
    module: 'twitch-chat-queue-filler'
  },
  website: {
    label: 'Website',
    caption: 'dashboard and API',
    description: 'Next.js app with the dashboard, the public API and the webhook receiver.',
    kind: 'service',
    x: 355,
    y: 400
  },
  spotify: {
    label: 'Spotify',
    caption: 'playback API',
    description: 'Provides the current track, playback and queue for connected accounts.',
    kind: 'external',
    x: 620,
    y: 50
  },
  redis: {
    label: 'Redis',
    caption: 'cache and actions',
    description: 'Keeps cooldowns, aliases, heartbeats and actions waiting for the bot.',
    kind: 'store',
    x: 620,
    y: 180
  },
  rabbit: {
    label: 'RabbitMQ',
    caption: 'work queues',
    description: 'Holds work for background services until they are ready to take it.',
    kind: 'store',
    x: 620,
    y: 310
  },
  mysql: {
    label: 'MySQL',
    caption: 'permanent storage',
    description: 'Stores channels, username history, emotes and command history.',
    kind: 'store',
    x: 620,
    y: 460
  },
  jobs: {
    label: 'Job manager',
    caption: 'scheduled tasks',
    description: 'Runs recurring tasks. A task pauses itself after ten failures in a row.',
    kind: 'service',
    x: 890,
    y: 110,
    module: 'kbot-job-manager'
  },
  logger: {
    label: 'Chat logger',
    caption: 'batched writes',
    description: 'Takes chat messages off the queue and stores them in batches.',
    kind: 'service',
    x: 890,
    y: 225,
    module: 'twitch-chat-message-logger'
  },
  updater: {
    label: 'Emote updater',
    caption: 'compares emote sets',
    description: 'Compares each channel with the providers and records what changed.',
    kind: 'service',
    x: 890,
    y: 340,
    module: 'update-emotes-list'
  },
  providers: {
    label: '7TV, BTTV, FFZ',
    caption: 'emote providers',
    description: 'The three third-party emote platforms the bot follows.',
    kind: 'external',
    x: 890,
    y: 460
  }
};

export interface FlowStep {
  from: NodeId;
  to: NodeId;
  text: string;
}

export interface Flow {
  id: string;
  label: string;
  summary: string;
  steps: FlowStep[];
}

export const FLOWS: Flow[] = [
  {
    id: 'command',
    label: 'Chat command',
    summary: 'Someone types “kb music” in chat.',
    steps: [
      { from: 'twitch', to: 'bot', text: 'The bot receives the chat message.' },
      {
        from: 'bot',
        to: 'redis',
        text: 'It resolves aliases and checks the user’s cooldown.'
      },
      { from: 'bot', to: 'spotify', text: 'The command asks Spotify what is playing.' },
      { from: 'bot', to: 'mysql', text: 'The command and its result are saved to history.' },
      {
        from: 'bot',
        to: 'twitch',
        text: 'The reply passes the safety checks and lands in chat.'
      }
    ]
  },
  {
    id: 'join',
    label: 'Adding the bot',
    summary: 'You press “Join channel” on your account page.',
    steps: [
      {
        from: 'browser',
        to: 'website',
        text: 'Your login decides the channel, so nobody can add it for you.'
      },
      {
        from: 'website',
        to: 'twitch',
        text: 'The website asks Twitch for your current channel name.'
      },
      {
        from: 'website',
        to: 'mysql',
        text: 'The channel is saved, so the bot returns after every restart.'
      },
      { from: 'website', to: 'redis', text: 'A join action is queued for the bot.' },
      { from: 'redis', to: 'bot', text: 'The bot checks for new actions every two seconds.' },
      { from: 'bot', to: 'twitch', text: 'It joins your channel and says hello.' }
    ]
  },
  {
    id: 'emotes',
    label: 'Emote tracking',
    summary: 'A tracked channel has not been checked for a day.',
    steps: [
      {
        from: 'jobs',
        to: 'mysql',
        text: 'The job manager looks for channels that are due for a check.'
      },
      { from: 'jobs', to: 'rabbit', text: 'Each channel becomes one message on a queue.' },
      { from: 'rabbit', to: 'updater', text: 'The emote updater takes the next channel.' },
      {
        from: 'updater',
        to: 'providers',
        text: 'It fetches the current emotes from all three providers.'
      },
      { from: 'updater', to: 'mysql', text: 'Additions and removals are saved with a date.' },
      { from: 'mysql', to: 'website', text: 'The emote checker reads the new history.' }
    ]
  },
  {
    id: 'logging',
    label: 'Chat logging',
    summary: 'A message is sent in a logged channel.',
    steps: [
      { from: 'twitch', to: 'filler', text: 'The queue filler receives the message.' },
      {
        from: 'filler',
        to: 'rabbit',
        text: 'It goes on a queue that holds about 10,000 messages.'
      },
      {
        from: 'rabbit',
        to: 'logger',
        text: 'The chat logger collects messages into a batch.'
      },
      {
        from: 'logger',
        to: 'mysql',
        text: 'The batch is written to the channel’s own log table.'
      }
    ]
  },
  {
    id: 'spotify',
    label: 'Connecting Spotify',
    summary: 'You connect Spotify on your account page.',
    steps: [
      {
        from: 'browser',
        to: 'website',
        text: 'You choose to connect Spotify while logged in with Twitch.'
      },
      { from: 'website', to: 'spotify', text: 'You approve access on Spotify’s own page.' },
      {
        from: 'spotify',
        to: 'website',
        text: 'Spotify sends back access for your account. Your password is never shared.'
      },
      { from: 'website', to: 'mysql', text: 'The connection is saved until you remove it.' }
    ]
  },
  {
    id: 'webhook',
    label: 'GitHub news',
    summary: 'A commit is pushed to the bot’s repository.',
    steps: [
      {
        from: 'github',
        to: 'website',
        text: 'GitHub sends an event, and the website verifies its signature.'
      },
      {
        from: 'website',
        to: 'redis',
        text: 'The event becomes a short message waiting for the bot.'
      },
      { from: 'redis', to: 'bot', text: 'The bot picks it up.' },
      { from: 'bot', to: 'twitch', text: 'The news appears in the bot’s own chat.' }
    ]
  }
];
