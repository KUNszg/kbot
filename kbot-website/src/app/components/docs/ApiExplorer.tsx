'use client';

import { useState } from 'react';
import { FiPlay } from 'react-icons/fi';

const MAX_PREVIEW_LENGTH = 1600;

interface Endpoint {
  path: string;
  description: string;
  param?: { name: string; label: string; example: string; extra?: string };
  note?: string;
}

const ENDPOINTS: Endpoint[] = [
  { path: '/api/stats', description: 'Users, commands run, uptime and message rate.' },
  {
    path: '/api/modules',
    description: 'Which services are online, and when each was last seen.'
  },
  { path: '/api/commands', description: 'Active commands with aliases, cooldowns and usage.' },
  { path: '/api/channels', description: 'Channels with emote tracking.' },
  {
    path: '/api/emotes',
    description: 'Emotes added to or removed from a channel.',
    param: { name: 'search', label: 'Channel', example: 'nymn', extra: '&limit=3' },
    note: 'Optional: view (added, removed), type (7tv, bttv, ffz), page and limit.'
  },
  {
    path: '/api/user',
    description: 'Recorded username history of a Twitch account.',
    param: { name: 'username', label: 'Username', example: 'ksyncbot' },
    note: 'Also accepts userid. Limited to 100 requests per minute. Opted-out users return 403.'
  },
  {
    path: '/api/randomemote',
    description: 'Three random emotes from tracked channels.',
    note: 'Limited to 100 requests per minute.'
  }
];

interface ApiResult {
  url: string;
  status: number | null;
  durationMs: number;
  body: string;
}

function formatBody(text: string): string {
  let body = text;
  try {
    body = JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    // Not JSON, shown as received
  }
  return body.length > MAX_PREVIEW_LENGTH
    ? `${body.slice(0, MAX_PREVIEW_LENGTH)}\n… (shortened here)`
    : body;
}

export default function ApiExplorer() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [paramValue, setParamValue] = useState('');
  const [result, setResult] = useState<ApiResult | null>(null);
  const [loading, setLoading] = useState(false);

  const { path, param, note } = ENDPOINTS[selectedIndex];
  const url = param
    ? `${path}?${param.name}=${encodeURIComponent(paramValue.trim())}${param.extra ?? ''}`
    : path;

  const selectEndpoint = (index: number) => {
    setSelectedIndex(index);
    setParamValue(ENDPOINTS[index].param?.example ?? '');
    setResult(null);
  };

  const sendRequest = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    const startedAt = performance.now();
    const getDuration = () => Math.round(performance.now() - startedAt);

    try {
      const response = await fetch(url);
      const body = formatBody(await response.text());
      setResult({ url, status: response.status, durationMs: getDuration(), body });
    } catch {
      setResult({
        url,
        status: null,
        durationMs: getDuration(),
        body: 'The request did not reach the server. Check your connection and try again.'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-gray-700 bg-gray-900 overflow-hidden grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <ul className="p-3 border-b lg:border-b-0 lg:border-r border-gray-700">
        {ENDPOINTS.map((endpoint, index) => (
          <li key={endpoint.path}>
            <button
              type="button"
              disabled={loading}
              aria-pressed={index === selectedIndex}
              onClick={() => selectEndpoint(index)}
              className={`w-full text-left p-3 rounded-lg cursor-pointer transition-colors ${
                index === selectedIndex ? 'bg-[#9146FF]/20' : 'hover:bg-gray-800'
              }`}
            >
              <span className="font-mono text-sm text-white">
                <span className="text-green-400">GET</span> {endpoint.path}
              </span>
              <span className="block text-sm text-gray-300 mt-1">{endpoint.description}</span>
            </button>
          </li>
        ))}
      </ul>

      <div className="p-5 flex flex-col">
        <form onSubmit={sendRequest} className="flex flex-wrap items-end gap-3">
          {param && (
            <label className="text-sm text-gray-300 flex-1 min-w-40">
              {param.label}
              <input
                required
                value={paramValue}
                onChange={event => setParamValue(event.target.value)}
                className="mt-1 block w-full bg-gray-800 text-white px-4 py-2.5 rounded-lg border border-gray-600 focus:border-[#9146FF] outline-none"
              />
            </label>
          )}
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 bg-[#9146FF] hover:bg-[#772ce8] disabled:opacity-60 text-white font-medium px-5 py-2.5 rounded-lg cursor-pointer transition-colors"
          >
            <FiPlay /> {loading ? 'Sending…' : 'Send request'}
          </button>
        </form>

        <pre className="mt-4 p-3 rounded-lg bg-black/40 border border-gray-700 text-sm text-gray-200 whitespace-pre-wrap break-all">
          {`curl "https://kunszg.com${url}"`}
        </pre>
        {note && <p className="text-sm text-gray-300 mt-3">{note}</p>}

        <div className="mt-4 flex-1" aria-live="polite">
          {result ? (
            <>
              <p className="text-sm text-gray-300 mb-2">
                {result.status === null ? 'No response' : `Status ${result.status}`},{' '}
                {result.durationMs} ms
              </p>
              <pre className="p-3 rounded-lg bg-black/40 border border-gray-700 text-xs text-gray-200 max-h-80 overflow-auto">
                {result.body}
              </pre>
            </>
          ) : (
            <p className="text-sm text-gray-400">
              Send the request to see the live response from this website.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
