import Link from 'next/link';
import { FiGithub } from 'react-icons/fi';

import ApiExplorer from './docs/ApiExplorer';
import ArchitectureMap from './docs/ArchitectureMap';
import DocsBlock from './docs/DocsBlock';
import EmoteChart from './docs/EmoteChart';
import MessagePipeline from './docs/MessagePipeline';

const CONTENTS = [
  { id: 'how-it-works', label: 'How it works' },
  { id: 'start', label: 'Get started' },
  { id: 'safety', label: 'Chat safety' },
  { id: 'emotes', label: 'Emote tracking' },
  { id: 'api', label: 'API' },
  { id: 'data', label: 'Your data' }
];

const START_STEPS = [
  {
    title: 'Log in with Twitch',
    text: 'Use the button in the sidebar. Your Twitch account decides which channel you manage.'
  },
  {
    title: 'Add the bot to your channel',
    text: 'Press “Join channel” on your account page. The bot says hello in chat once it arrives.'
  },
  {
    title: 'Connect Spotify',
    text: 'Optional. It lets you show, play and queue songs from chat. Playing and queueing need Spotify Premium.'
  }
];

const TRY_COMMANDS = [
  { command: 'kb ping', text: 'Check that the bot is there' },
  { command: 'kb music', text: 'Show what you are listening to' },
  { command: 'kb music queue <song>', text: 'Add a song to your Spotify queue' },
  { command: 'kb namechange <user>', text: 'See an account’s earlier names' }
];

const DATA_CONTROLS = [
  {
    topic: 'The bot on your channel',
    stored: 'Channel name, chat messages and emote changes',
    control: 'Remove the bot on your account page. Logs collected earlier are kept.'
  },
  {
    topic: 'Spotify connection',
    stored: 'Access to your Spotify account, without your password',
    control: 'Disconnect it on your account page at any time.'
  },
  {
    topic: 'What you are listening to',
    stored: 'Nothing, it is read from Spotify when someone asks',
    control: 'Type “kb music disallow” so that only you can look it up.'
  },
  {
    topic: 'Website account',
    stored: 'Twitch username, email and profile picture',
    control: 'Unlink your account to delete your profile and connected apps.'
  }
];

const linkClass =
  'text-white underline underline-offset-4 decoration-[#9146FF] hover:decoration-white transition-colors';

export default function DocsSection() {
  return (
    <div className="max-w-6xl mx-auto pt-10 md:pt-0">
      <header className="mb-8">
        <h1 className="text-5xl font-extrabold text-white mb-4">
          See how <span className="text-[#9146FF]">KsyncBot</span> works
        </h1>
        <p className="text-lg text-gray-300 max-w-2xl leading-relaxed">
          Follow a chat message through the system, test the safety checks and call the API,
          all from this page.
        </p>
      </header>

      <nav
        aria-label="On this page"
        className="sticky top-0 z-30 -mx-6 md:-mx-8 px-6 md:px-8 py-3 mb-12 bg-gray-800 border-b border-gray-700 overflow-x-auto"
      >
        <ul className="flex gap-1 whitespace-nowrap">
          {CONTENTS.map(({ id, label }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className="block px-3 py-2 rounded-lg text-sm text-gray-300 hover:bg-gray-700 hover:text-white transition-colors"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="space-y-20">
        <DocsBlock
          id="how-it-works"
          title="How it works"
          lead="KsyncBot is a group of small services that pass work to each other. Choose a flow to watch it travel, or select a step to stop there."
        >
          <ArchitectureMap />
        </DocsBlock>

        <DocsBlock
          id="start"
          title="Get started"
          lead="You can have the bot in your chat in about a minute."
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <ol className="space-y-6">
              {START_STEPS.map((step, index) => (
                <li key={step.title} className="flex gap-4">
                  <span className="shrink-0 w-9 h-9 rounded-full bg-[#9146FF] text-white font-semibold flex items-center justify-center">
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="font-semibold text-white">{step.title}</h3>
                    <p className="text-gray-300 mt-1">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div>
              <h3 className="font-semibold text-white mb-3">Then try these in chat</h3>
              <dl className="rounded-xl border border-gray-700 bg-gray-900 divide-y divide-gray-700">
                {TRY_COMMANDS.map(({ command, text }) => (
                  <div key={command} className="p-4">
                    <dt className="font-mono text-sm text-white">{command}</dt>
                    <dd className="text-sm text-gray-300 mt-1">{text}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-gray-300">
                <Link href="/account" className={linkClass}>
                  Open your account
                </Link>{' '}
                or{' '}
                <Link href="/commands" className={linkClass}>
                  see all commands
                </Link>
                .
              </p>
            </div>
          </div>
        </DocsBlock>

        <DocsBlock
          id="safety"
          title="Chat safety"
          lead="Every message goes through the same checks, in this order. The first four decide whether the bot reacts, and the last three decide what it may say."
        >
          <MessagePipeline />
        </DocsBlock>

        <DocsBlock
          id="emotes"
          title="Emote tracking"
          lead="Tracked channels are compared with 7TV, BetterTTV and FrankerFaceZ on a schedule. This chart is built from the recorded history."
        >
          <EmoteChart />
          <p className="mt-4 text-gray-300">
            Look up any tracked channel in the{' '}
            <Link href="/emotechecker" className={linkClass}>
              emote checker
            </Link>
            .
          </p>
        </DocsBlock>

        <DocsBlock
          id="api"
          title="API"
          lead="The data behind this website is public and read-only. You do not need a key."
        >
          <ApiExplorer />
        </DocsBlock>

        <DocsBlock
          id="data"
          title="Your data"
          lead="What KsyncBot keeps, and how you stay in control of it."
        >
          <div className="rounded-xl border border-gray-700 bg-gray-900 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-gray-300 border-b border-gray-700">
                <tr>
                  <th className="p-4 font-medium">Feature</th>
                  <th className="p-4 font-medium">What is stored</th>
                  <th className="p-4 font-medium">Your control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {DATA_CONTROLS.map(({ topic, stored, control }) => (
                  <tr key={topic} className="align-top">
                    <th scope="row" className="p-4 font-semibold text-white">
                      {topic}
                    </th>
                    <td className="p-4 text-gray-300">{stored}</td>
                    <td className="p-4 text-gray-300">{control}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-gray-300">
            Read the{' '}
            <Link href="/privacy" className={linkClass}>
              privacy policy
            </Link>{' '}
            for the details, or write to{' '}
            <a href="mailto:dev@kunszg.com" className={linkClass}>
              dev@kunszg.com
            </a>
            .
          </p>
        </DocsBlock>

        <footer className="border-t border-gray-700 py-8">
          <a
            href="https://github.com/KUNszg/kbot"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-gray-300 hover:text-white transition-colors"
          >
            <FiGithub /> KsyncBot is open source. Read the code and setup guide on GitHub
          </a>
        </footer>
      </div>
    </div>
  );
}
