'use client';

import { motion } from 'framer-motion';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { FiCheck, FiCopy, FiRefreshCw, FiSkipForward, FiX } from 'react-icons/fi';

import { EvolutionPuzzle, evolutionleDecoys, evolutionlePuzzles } from '@/lib/evolutionlePuzzles';

type GameStatus = 'playing' | 'won' | 'lost';
type Mode = 'daily' | 'practice';

interface GameState {
  puzzleId: string;
  // null means the attempt was skipped
  guesses: (string | null)[];
  status: GameStatus;
}

interface DailyState extends GameState {
  dayNumber: number;
}

interface Stats {
  played: number;
  won: number;
  streak: number;
  maxStreak: number;
  lastPlayedDay: number;
}

const LAUNCH_DATE = new Date(2026, 9, 25);
const DAILY_STORAGE_KEY = 'evolutionle:daily';
const STATS_STORAGE_KEY = 'evolutionle:stats';
const CANVAS_SIZE = 320;
// pixel blocks across the image for each guess stage, revealed stages are rendered sharp
const STAGE_RESOLUTIONS = [12, 24, 48];

const emptyStats: Stats = { played: 0, won: 0, streak: 0, maxStreak: 0, lastPlayedDay: 0 };

const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9ł]/g, '');

const isCorrectGuess = (puzzle: EvolutionPuzzle, guess: string) => {
  const normalizedGuess = normalize(guess);
  return [puzzle.answer, ...puzzle.aliases].some(name => normalize(name) === normalizedGuess);
};

const getDayNumber = () => {
  const today = new Date();
  const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.max(1, Math.round((todayMidnight.getTime() - LAUNCH_DATE.getTime()) / 86400000) + 1);
};

// deterministic shuffle so every player gets the same daily puzzle without a backend
const dailyOrder = (() => {
  let seed = 20261025;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const order = evolutionlePuzzles.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
})();

const getDailyPuzzle = (dayNumber: number) =>
  evolutionlePuzzles[dailyOrder[(dayNumber - 1) % dailyOrder.length]];

const getPuzzle = (id: string) => evolutionlePuzzles.find(p => p.id === id) ?? evolutionlePuzzles[0];

const getStageImage = (puzzle: EvolutionPuzzle, index: number) =>
  puzzle.stages[index].image ?? `/evolutionle/${puzzle.id}/${index + 1}.png`;

const readStorage = <T,>(key: string): T | null => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
};

const writeStorage = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage unavailable (private mode etc.), progress just won't persist
  }
};

function StageImage({
  src,
  alt,
  year,
  clue,
  resolution,
  silhouette
}: {
  src: string;
  alt: string;
  year: string;
  clue: string;
  resolution: number | null;
  silhouette: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  useEffect(() => {
    const image = new Image();
    let cancelled = false;

    image.onload = () => {
      const canvas = canvasRef.current;
      if (cancelled || !canvas) return;

      const size = CANVAS_SIZE * (window.devicePixelRatio || 1);
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const scale = Math.min(size / image.width, size / image.height);
      const width = image.width * scale;
      const height = image.height * scale;
      const x = (size - width) / 2;
      const y = (size - height) / 2;
      ctx.clearRect(0, 0, size, size);

      if (!resolution) {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(image, x, y, width, height);
        return;
      }

      // draw downscaled, then blow it back up without smoothing to get chunky pixels
      const ratio = resolution / size;
      const small = document.createElement('canvas');
      small.width = resolution;
      small.height = resolution;
      const smallCtx = small.getContext('2d');
      if (!smallCtx) return;
      smallCtx.drawImage(image, x * ratio, y * ratio, width * ratio, height * ratio);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(small, 0, 0, size, size);
    };
    image.onerror = () => !cancelled && setFailedSrc(src);
    image.src = src;

    return () => {
      cancelled = true;
    };
  }, [src, resolution]);

  if (failedSrc === src) {
    return (
      <div className="w-full max-w-[320px] aspect-square rounded-lg bg-gradient-to-br from-gray-700 to-gray-900 border border-gray-600 flex flex-col items-center justify-center p-6 text-center">
        <span className="text-5xl font-black text-purple-300 mb-4">{year}</span>
        <p className="text-gray-300 text-sm leading-relaxed">{clue}</p>
      </div>
    );
  }

  // the filter goes on the canvas only, so the background doesn't turn white with it
  return (
    <div className="w-full max-w-[320px] aspect-square rounded-lg bg-gray-800 border border-gray-700 overflow-hidden">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={alt}
        className="w-full h-full"
        style={silhouette ? { filter: 'brightness(0) invert(1)' } : undefined}
      />
    </div>
  );
}

export default function EvolutionleSection() {
  const [isClient, setIsClient] = useState(false);
  const [mode, setMode] = useState<Mode>('daily');
  const [dayNumber, setDayNumber] = useState(1);
  const [daily, setDaily] = useState<DailyState | null>(null);
  const [practice, setPractice] = useState<GameState | null>(null);
  const [stats, setStats] = useState<Stats>(emptyStats);
  const [guess, setGuess] = useState('');
  // a manually picked earlier stage, only valid until the game progresses
  const [pickedStage, setPickedStage] = useState<{ stage: number; at: string } | null>(null);
  const [shake, setShake] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const today = getDayNumber();
    const saved = readStorage<DailyState>(DAILY_STORAGE_KEY);
    const puzzle = getDailyPuzzle(today);

    // localStorage and the current date only exist on the client, so state is restored after mount
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDayNumber(today);
    setDaily(
      saved && saved.dayNumber === today && saved.puzzleId === puzzle.id
        ? saved
        : { dayNumber: today, puzzleId: puzzle.id, guesses: [], status: 'playing' }
    );
    setStats(readStorage<Stats>(STATS_STORAGE_KEY) ?? emptyStats);
    setIsClient(true);
  }, []);

  const game = mode === 'daily' ? daily : practice;
  const puzzle = game ? getPuzzle(game.puzzleId) : null;
  const attempts = puzzle ? puzzle.stages.length - 1 : 0;
  const currentStage = game && game.status === 'playing' ? game.guesses.length : attempts;

  const progressKey = `${mode}:${game?.puzzleId}:${currentStage}`;
  const viewedStage = pickedStage?.at === progressKey ? pickedStage.stage : currentStage;

  const suggestions = useMemo(
    () =>
      Array.from(new Set([...evolutionlePuzzles.map(p => p.answer), ...evolutionleDecoys])).sort(
        (a, b) => a.localeCompare(b)
      ),
    []
  );

  const startPractice = () => {
    const pool = evolutionlePuzzles.filter(p => p.id !== practice?.puzzleId && p.id !== daily?.puzzleId);
    const next = pool[Math.floor(Math.random() * pool.length)] ?? evolutionlePuzzles[0];
    setPractice({ puzzleId: next.id, guesses: [], status: 'playing' });
    setMode('practice');
    setGuess('');
  };

  const finishDaily = (state: DailyState) => {
    if (state.status === 'playing' || stats.lastPlayedDay === state.dayNumber) return;
    const won = state.status === 'won';
    const continuesStreak = stats.lastPlayedDay === state.dayNumber - 1;
    const streak = won ? (continuesStreak ? stats.streak + 1 : 1) : 0;
    const next: Stats = {
      played: stats.played + 1,
      won: stats.won + (won ? 1 : 0),
      streak,
      maxStreak: Math.max(stats.maxStreak, streak),
      lastPlayedDay: state.dayNumber
    };
    setStats(next);
    writeStorage(STATS_STORAGE_KEY, next);
  };

  const submitAttempt = (value: string | null) => {
    if (!game || !puzzle || game.status !== 'playing') return;

    const correct = value !== null && isCorrectGuess(puzzle, value);
    const guesses = [...game.guesses, value];
    const status: GameStatus = correct ? 'won' : guesses.length >= attempts ? 'lost' : 'playing';
    const next = { ...game, guesses, status };

    if (!correct) setShake(s => s + 1);
    setGuess('');

    if (mode === 'daily') {
      const nextDaily = next as DailyState;
      setDaily(nextDaily);
      writeStorage(DAILY_STORAGE_KEY, nextDaily);
      finishDaily(nextDaily);
    } else {
      setPractice(next);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (guess.trim()) submitAttempt(guess.trim());
  };

  const getResultSquares = () =>
    game
      ? Array.from({ length: attempts }, (_, i) => {
          if (i >= game.guesses.length) return '⬜';
          if (game.status === 'won' && i === game.guesses.length - 1) return '🟩';
          return game.guesses[i] === null ? '⬛' : '🟥';
        }).join('')
      : '';

  const shareResult = async () => {
    if (!game || !puzzle) return;
    const score = game.status === 'won' ? game.guesses.length : 'X';
    const title = mode === 'daily' ? `Evolutionle #${dayNumber}` : 'Evolutionle (practice)';

    try {
      await navigator.clipboard.writeText(
        `${title} ${score}/${attempts}\n${getResultSquares()}\n${window.location.href}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard blocked, nothing to do
    }
  };

  if (!isClient || !game || !puzzle) return null;

  const isOver = game.status !== 'playing';
  const stage = puzzle.stages[viewedStage];
  const resolution = isOver || viewedStage >= attempts ? null : STAGE_RESOLUTIONS[viewedStage] ?? null;
  const silhouette = !isOver && (stage.silhouette ?? viewedStage === 0);

  return (
    <div className="max-w-4xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="text-4xl font-bold text-white mb-2">Evolutionle</h1>
        <p className="text-gray-400">
          Guess the brand or invention from how its look evolved over time.
        </p>
      </motion.div>

      <div className="flex gap-2 mb-6">
        <button
          type="button"
          onClick={() => setMode('daily')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
            mode === 'daily' ? 'bg-purple-600' : 'bg-gray-700 hover:bg-gray-600'
          }`}
        >
          Daily #{dayNumber}
        </button>
        <button
          type="button"
          onClick={() => (practice ? setMode('practice') : startPractice())}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
            mode === 'practice' ? 'bg-purple-600' : 'bg-gray-700 hover:bg-gray-600'
          }`}
        >
          Practice
        </button>
      </div>

      <div className="bg-gray-900 rounded-lg p-6 shadow-xl border border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <span className="text-xs uppercase tracking-widest font-bold text-gray-400">
            {puzzle.category === 'brand' ? 'Brand' : 'Invention'}
          </span>
          <span className="text-xs uppercase tracking-widest font-bold text-gray-400">
            {isOver ? 'Finished' : `Attempt ${currentStage + 1} / ${attempts}`}
          </span>
        </div>

        <motion.div
          key={shake}
          animate={shake ? { x: [0, -8, 8, -6, 6, 0] } : undefined}
          transition={{ duration: 0.4 }}
          className="flex flex-col items-center"
        >
          <StageImage
            src={getStageImage(puzzle, viewedStage)}
            alt={`Stage ${viewedStage + 1} (${stage.year})`}
            year={stage.year}
            clue={stage.clue}
            resolution={resolution}
            silhouette={silhouette}
          />
          <div className="mt-4 text-center max-w-md">
            <span className="inline-block bg-purple-600/30 text-purple-200 text-sm font-bold px-3 py-1 rounded-full mb-2">
              {stage.year}
            </span>
            <p className="text-gray-300 text-sm">{stage.clue}</p>
          </div>
        </motion.div>

        <div className="flex justify-center gap-2 mt-6">
          {puzzle.stages.map((s, i) => {
            const unlocked = i <= currentStage;
            return (
              <button
                key={i}
                type="button"
                disabled={!unlocked}
                onClick={() => setPickedStage({ stage: i, at: progressKey })}
                className={`w-16 py-2 rounded-lg text-xs font-bold transition-colors ${
                  !unlocked
                    ? 'bg-gray-800 text-gray-600 cursor-not-allowed'
                    : i === viewedStage
                      ? 'bg-purple-600 text-white cursor-pointer'
                      : 'bg-gray-700 text-gray-200 hover:bg-gray-600 cursor-pointer'
                }`}
              >
                {unlocked ? s.year : '?'}
              </button>
            );
          })}
        </div>

        {game.guesses.length > 0 && (
          <ul className="mt-6 space-y-2">
            {game.guesses.map((g, i) => {
              const correct = game.status === 'won' && i === game.guesses.length - 1;
              return (
                <li
                  key={i}
                  className={`flex items-center gap-3 px-4 py-2 rounded-lg text-sm ${
                    correct ? 'bg-green-600/30 text-green-200' : 'bg-gray-800 text-gray-300'
                  }`}
                >
                  {correct ? (
                    <FiCheck className="text-green-400" />
                  ) : g === null ? (
                    <FiSkipForward className="text-gray-500" />
                  ) : (
                    <FiX className="text-red-400" />
                  )}
                  <span>{g ?? 'Skipped'}</span>
                  <span className="ml-auto text-xs text-gray-500">{puzzle.stages[i].year}</span>
                </li>
              );
            })}
          </ul>
        )}

        {!isOver ? (
          <form onSubmit={handleSubmit} className="mt-6 flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              list="evolutionle-suggestions"
              value={guess}
              onChange={e => setGuess(e.target.value)}
              placeholder="Type a brand or invention..."
              className="flex-1 px-4 py-2 rounded-lg bg-gray-800 border border-gray-600 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
              autoComplete="off"
            />
            <datalist id="evolutionle-suggestions">
              {suggestions.map(s => (
                <option key={s} value={s} />
              ))}
            </datalist>
            <button
              type="submit"
              disabled={!guess.trim()}
              className="px-6 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed font-semibold cursor-pointer transition-colors"
            >
              Guess
            </button>
            <button
              type="button"
              onClick={() => submitAttempt(null)}
              className="px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 font-semibold cursor-pointer transition-colors flex items-center justify-center gap-2"
            >
              <FiSkipForward /> Skip
            </button>
          </form>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`mt-6 rounded-lg p-6 text-center ${
              game.status === 'won'
                ? 'bg-gradient-to-br from-green-600 to-emerald-700'
                : 'bg-gradient-to-br from-red-700 to-gray-800'
            }`}
          >
            <p className="text-sm uppercase tracking-widest font-bold text-white/80 mb-1">
              {game.status === 'won'
                ? `Got it in ${game.guesses.length} / ${attempts}`
                : 'Out of attempts'}
            </p>
            <p className="text-3xl font-black text-white mb-3">{puzzle.answer}</p>
            <p className="text-3xl tracking-[0.3em] mb-3 select-all">{getResultSquares()}</p>
            <p className="text-white/80 text-sm mb-5">{puzzle.fact}</p>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={shareResult}
                className="px-4 py-2 rounded-lg bg-white/20 hover:bg-white/30 font-semibold cursor-pointer transition-colors flex items-center gap-2"
              >
                <FiCopy /> {copied ? 'Copied!' : 'Share'}
              </button>
              <button
                type="button"
                onClick={startPractice}
                className="px-4 py-2 rounded-lg bg-white/20 hover:bg-white/30 font-semibold cursor-pointer transition-colors flex items-center gap-2"
              >
                <FiRefreshCw /> {mode === 'daily' ? 'Practice round' : 'Next puzzle'}
              </button>
            </div>
          </motion.div>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
        {[
          { label: 'Played', value: stats.played },
          {
            label: 'Win %',
            value: stats.played ? Math.round((stats.won / stats.played) * 100) : 0
          },
          { label: 'Streak', value: stats.streak },
          { label: 'Best streak', value: stats.maxStreak }
        ].map(s => (
          <div key={s.label} className="bg-gray-900 rounded-lg p-4 text-center border border-gray-700">
            <p className="text-2xl font-bold text-white">{s.value}</p>
            <p className="text-xs uppercase tracking-widest text-gray-400">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="bg-gray-900 rounded-lg p-6 mt-6 border border-gray-700">
        <h3 className="text-lg font-semibold text-white mb-3">How to play</h3>
        <ul className="list-disc list-inside text-gray-400 text-sm space-y-1">
          <li>Attempt 1 shows a pixelated silhouette of the earliest version.</li>
          <li>Every wrong guess or skip reveals a later, sharper version.</li>
          <li>Name the brand or invention before its modern look is revealed.</li>
          <li>A new daily puzzle appears every day at midnight; practice rounds are unlimited.</li>
        </ul>
      </div>
    </div>
  );
}
