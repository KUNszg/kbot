'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  FiSearch,
  FiExternalLink,
  FiChevronLeft,
  FiChevronRight,
  FiFilter
} from 'react-icons/fi';
import Image from 'next/image';

const SUGGESTION_DELAY_MS = 250;

interface Emote {
  ID: number;
  channel: string;
  emote: string;
  url: string;
  type: 'bttv' | 'ffz' | '7tv';
  emoteId: string | null;
  sevenTvId: string | null;
  date: string;
}

type ViewMode = 'added' | 'removed';
type EmoteFilter = 'all' | 'bttv' | 'ffz' | 'sevenTv';

interface LoadEmotesOptions {
  channel?: string;
  view?: ViewMode;
  filter?: EmoteFilter;
  targetPage?: number;
}

export default function EmoteCheckerSection() {
  const [search, setSearch] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchedChannel, setSearchedChannel] = useState('');
  const [loading, setLoading] = useState(false);
  const [emotes, setEmotes] = useState<Emote[]>([]);
  const [stats, setStats] = useState({
    totalAdded: 0,
    totalRemoved: 0,
    currentTotal: 0,
    bttv: 0,
    ffz: 0,
    sevenTv: 0
  });
  const [lastUpdate, setLastUpdate] = useState<string>('');
  const [viewMode, setViewMode] = useState<ViewMode>('added');
  const [activeFilter, setActiveFilter] = useState<EmoteFilter>('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const searchText = search.trim().toLowerCase();

  useEffect(() => {
    if (!showSuggestions) return;

    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/channels/suggestions?search=${encodeURIComponent(searchText)}`,
          { signal: controller.signal }
        );
        if (res.ok) setSuggestions(await res.json());
      } catch (err) {
        if (!controller.signal.aborted) console.error('Error fetching suggestions:', err);
      }
    }, SUGGESTION_DELAY_MS);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [searchText, showSuggestions]);

  // Older suggestions stay visible while new ones load, as long as they still match
  const visibleSuggestions = showSuggestions
    ? suggestions.filter(channel => channel.toLowerCase().includes(searchText))
    : [];

  // Applies the given view, filter and page, then loads matching emotes for the channel
  const loadEmotes = async ({
    channel = searchedChannel,
    view = viewMode,
    filter = activeFilter,
    targetPage = 1
  }: LoadEmotesOptions) => {
    setViewMode(view);
    setActiveFilter(filter);
    setPage(targetPage);
    if (!channel) return;

    setLoading(true);
    try {
      const typeParam =
        filter !== 'all' ? `&type=${filter === 'sevenTv' ? '7tv' : filter}` : '';
      const res = await fetch(
        `/api/emotes?search=${encodeURIComponent(channel.toLowerCase())}&page=${targetPage}&limit=50&view=${view}${typeParam}`
      );
      const data = await res.json();
      setEmotes(data.emotes || []);
      setStats(data.stats);
      setTotalPages(data.totalPages || 1);
      setLastUpdate(data.lastUpdate ? new Date(data.lastUpdate).toLocaleString() : 'Never');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const searchChannel = (channel: string) => {
    const target = channel.trim();
    if (!target) return;
    setSearch(target);
    setSearchedChannel(target);
    setShowSuggestions(false);
    loadEmotes({ channel: target, filter: 'all' });
  };

  const toggleFilter = (filter: 'bttv' | 'ffz' | 'sevenTv') => {
    loadEmotes({ filter: activeFilter === filter ? 'all' : filter });
  };

  const handleViewChange = (mode: 'added' | 'removed') => {
    loadEmotes({ view: mode, filter: 'all' });
  };

  const getProviderUrl = (emote: Emote) => {
    const isVal = (v: string | null) => v && v !== '\\N' && v !== 'null';
    if (emote.type === '7tv' && isVal(emote.sevenTvId))
      return `https://7tv.app/emotes/${emote.sevenTvId}`;
    if (emote.type === 'ffz' && isVal(emote.emoteId))
      return `https://www.frankerfacez.com/emoticon/${emote.emoteId}`;
    if (emote.type === 'bttv') {
      const id = isVal(emote.emoteId)
        ? emote.emoteId
        : emote.url.split('/emote/')[1]?.split('/')[0];
      if (id) return `https://betterttv.com/emotes/${id}`;
    }
    return null;
  };

  const handleRowClick = (emote: Emote) => {
    const providerUrl = getProviderUrl(emote);
    if (providerUrl) window.open(providerUrl, '_blank', 'noopener,noreferrer');
  };

  const handleImageClick = (e: React.MouseEvent, url: string) => {
    e.stopPropagation();
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="relative min-h-screen pb-20 max-w-6xl mx-auto px-4">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-8"
      >
        <h1 className="text-5xl font-extrabold mb-2 text-white">
          Emote <span className="text-[#9146FF]">Checker</span>
        </h1>
        <p className="text-gray-400">Track additions and removals in monitored channels</p>
      </motion.div>

      <div
        className="max-w-2xl mx-auto mb-10 relative"
        onBlur={e => {
          if (!e.currentTarget.contains(e.relatedTarget)) setShowSuggestions(false);
        }}
        onKeyDown={e => {
          if (e.key === 'Escape') setShowSuggestions(false);
        }}
      >
        <form
          onSubmit={e => {
            e.preventDefault();
            searchChannel(search);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={search}
            autoComplete="off"
            onFocus={() => setShowSuggestions(true)}
            onClick={() => setShowSuggestions(true)}
            onChange={e => {
              setSearch(e.target.value);
              setShowSuggestions(true);
            }}
            placeholder="Enter a channel name..."
            className="w-full bg-gray-800 text-white px-6 py-4 rounded-lg border border-gray-700 focus:border-[#9146FF] outline-none transition-colors"
          />
          <button
            type="submit"
            className="bg-[#9146FF] hover:bg-[#7c3aed] px-6 rounded-lg transition-colors cursor-pointer text-white"
          >
            <FiSearch size={20} />
          </button>
        </form>

        {visibleSuggestions.length > 0 && (
          <ul className="absolute w-full mt-2 bg-gray-800 border border-gray-700 rounded-lg shadow-2xl z-50 overflow-hidden divide-y divide-gray-700">
            {visibleSuggestions.map(channel => (
              <li key={channel}>
                <button
                  type="button"
                  onClick={() => searchChannel(channel)}
                  className="w-full p-4 text-left text-white hover:bg-[#9146FF]/20 focus:bg-[#9146FF]/20 outline-none cursor-pointer"
                >
                  {channel}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {loading && page === 1 ? (
        <div className="text-center text-gray-400 py-10">Fetching records...</div>
      ) : emotes.length > 0 || activeFilter !== 'all' ? (
        <div className="space-y-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-5xl mx-auto">
            <button
              onClick={() => toggleFilter('bttv')}
              className={`p-6 rounded-lg border transition-all flex flex-col justify-center min-h-[110px] cursor-pointer ${activeFilter === 'bttv' ? 'bg-[#9146FF]/20 border-[#9146FF] shadow-[0_0_15px_rgba(145,70,255,0.3)]' : 'bg-gray-800 border-gray-700 hover:border-gray-500'}`}
            >
              <div className="text-3xl font-bold text-[#9146FF]">{stats.bttv}</div>
              <div className="text-xs text-gray-400 uppercase tracking-widest mt-1">BTTV</div>
            </button>
            <button
              onClick={() => toggleFilter('ffz')}
              className={`p-6 rounded-lg border transition-all flex flex-col justify-center min-h-[110px] cursor-pointer ${activeFilter === 'ffz' ? 'bg-green-500/20 border-green-500 shadow-[0_0_15px_rgba(34,197,94,0.3)]' : 'bg-gray-800 border-gray-700 hover:border-gray-500'}`}
            >
              <div className="text-3xl font-bold text-green-500">{stats.ffz}</div>
              <div className="text-xs text-gray-400 uppercase tracking-widest mt-1">FFZ</div>
            </button>
            <button
              onClick={() => toggleFilter('sevenTv')}
              className={`p-6 rounded-lg border transition-all flex flex-col justify-center min-h-[110px] cursor-pointer ${activeFilter === 'sevenTv' ? 'bg-blue-500/20 border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.3)]' : 'bg-gray-800 border-gray-700 hover:border-gray-500'}`}
            >
              <div className="text-3xl font-bold text-blue-500">{stats.sevenTv}</div>
              <div className="text-xs text-gray-400 uppercase tracking-widest mt-1">7TV</div>
            </button>
            <div className="bg-gray-800 p-6 rounded-lg border border-gray-700 text-center flex flex-col justify-center min-h-[110px]">
              <div className="text-sm font-bold text-white leading-tight">{lastUpdate}</div>
              <div className="text-[10px] text-gray-500 uppercase tracking-widest mt-2">
                Last Scanned
              </div>
            </div>
          </div>

          <div className="flex justify-center flex-col items-center gap-4">
            <div className="inline-flex rounded-lg bg-gray-900 p-1 border border-gray-800 shadow-inner">
              <button
                onClick={() => handleViewChange('added')}
                className={`px-8 py-2 rounded-md text-sm font-bold transition-all ${viewMode === 'added' ? 'bg-[#9146FF] text-white shadow-lg' : 'text-gray-500 hover:text-white'}`}
              >
                Added ({stats.totalAdded})
              </button>
              <button
                onClick={() => handleViewChange('removed')}
                className={`px-8 py-2 rounded-md text-sm font-bold transition-all ${viewMode === 'removed' ? 'bg-[#9146FF] text-white shadow-lg' : 'text-gray-500 hover:text-white'}`}
              >
                Removed ({stats.totalRemoved})
              </button>
            </div>
            {activeFilter !== 'all' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center gap-2 text-[#9146FF] bg-[#9146FF]/10 px-3 py-1 rounded-full border border-[#9146FF]/30 text-xs"
              >
                <FiFilter /> Filtering by {activeFilter.toUpperCase()}
                <button
                  onClick={() => loadEmotes({ filter: 'all' })}
                  className="ml-1 hover:text-white cursor-pointer font-bold"
                >
                  ✕
                </button>
              </motion.div>
            )}
          </div>

          <div className="bg-gray-800 border border-gray-700 rounded-lg overflow-hidden shadow-2xl relative">
            {loading && (
              <div className="absolute inset-0 bg-black/20 backdrop-blur-[1px] z-10 flex items-center justify-center text-white font-bold">
                Updating...
              </div>
            )}
            <table className="w-full text-left table-fixed">
              <thead className="bg-black/30 text-gray-400 text-xs uppercase tracking-widest font-bold">
                <tr>
                  <th className="px-6 py-4 w-20">Emote</th>
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4 w-24">Type</th>
                  <th className="px-6 py-4 w-32">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {emotes.length > 0 ? (
                  emotes.map((emote, idx) => (
                    <tr
                      key={idx}
                      onClick={() => handleRowClick(emote)}
                      className="hover:bg-white/5 group cursor-pointer transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div
                          className="relative w-8 h-8 hover:scale-125 transition-transform"
                          onClick={e => handleImageClick(e, emote.url)}
                        >
                          <Image
                            src={emote.url}
                            alt={emote.emote}
                            fill
                            className="object-contain"
                            unoptimized
                          />
                        </div>
                      </td>
                      <td className="px-6 py-4 text-white font-medium group-hover:text-[#9146FF]">
                        <div className="flex items-center gap-2 overflow-hidden">
                          <span className="truncate">{emote.emote}</span>
                          <FiExternalLink className="shrink-0 opacity-0 group-hover:opacity-100 text-xs transition-opacity" />
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2 py-1 rounded text-[10px] font-black uppercase border border-gray-600 ${emote.type === '7tv' ? 'text-blue-400' : emote.type === 'ffz' ? 'text-green-400' : 'text-purple-400'}`}
                        >
                          {emote.type}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-500 text-xs truncate">
                        {new Date(emote.date).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="text-center py-10 text-gray-500 italic">
                      No emotes found for this filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-center gap-6 mt-10">
            <button
              disabled={page === 1}
              onClick={() => loadEmotes({ targetPage: page - 1 })}
              className="p-3 rounded-lg bg-gray-800 text-white border border-gray-700 disabled:opacity-20 cursor-pointer hover:bg-gray-700"
            >
              <FiChevronLeft size={24} />
            </button>
            <div className="text-gray-400 text-sm font-medium">
              Page <span className="text-white font-bold">{page}</span> of{' '}
              <span className="text-white font-bold">{totalPages}</span>
            </div>
            <button
              disabled={page === totalPages}
              onClick={() => loadEmotes({ targetPage: page + 1 })}
              className="p-3 rounded-lg bg-gray-800 text-white border border-gray-700 disabled:opacity-20 cursor-pointer hover:bg-gray-700"
            >
              <FiChevronRight size={24} />
            </button>
          </div>
        </div>
      ) : (
        searchedChannel &&
        !loading && (
          <div className="text-center text-gray-500 py-20 italic bg-gray-900/50 rounded-xl border border-dashed border-gray-800">
            No records found for &ldquo;{searchedChannel}&rdquo;
          </div>
        )
      )}
    </div>
  );
}
