'use client';

import { useEffect, useState } from 'react';
import { useReducedMotionSafe } from './useReducedMotionSafe';
import { FiCheck, FiRotateCcw, FiX } from 'react-icons/fi';

const STAGE_DURATION_MS = 520;

const STAGES = [
  { title: 'Alias', detail: 'Turns “nc” into “namechange”' },
  { title: 'Prefix', detail: 'Is it a known “kb” command?' },
  { title: 'Cooldown', detail: 'One command every 5 seconds' },
  { title: 'Ban list', detail: 'Is the user allowed to use the bot?' },
  { title: 'Run', detail: 'Runs the command and logs it' },
  { title: 'Blocked terms', detail: 'Stops replies with slurs' },
  { title: 'Mass ping', detail: 'Stops replies naming 3 or more chatters' },
  { title: 'Banphrases', detail: 'Asks the channel’s own filter' }
];

interface Scenario {
  label: string;
  message: string;
  /** Index of the stage that stops the message */
  stoppedAt?: number;
  reply?: string;
  explanation: string;
}

const SCENARIOS: Scenario[] = [
  {
    label: 'A normal command',
    message: 'kb ping',
    reply: 'viewer, pong! Running for 3d 4h, project website: https://kunszg.com',
    explanation: 'Every check passes, so the reply goes to chat.'
  },
  {
    label: 'An alias',
    message: 'kb nc @friend',
    reply: 'viewer, name changes detected (1): old_friend => friend',
    explanation: '“nc” is short for “namechange”. The rest works like any other command.'
  },
  {
    label: 'Ordinary chat',
    message: 'hello everyone',
    stoppedAt: 1,
    explanation: 'There is no “kb” prefix, so the bot stays silent.'
  },
  {
    label: 'Too fast',
    message: 'kb ping (again)',
    stoppedAt: 2,
    explanation: 'The user is still on cooldown. The bot ignores the command without replying.'
  },
  {
    label: 'A mass ping',
    message: 'kb nc @renamed_a_lot',
    stoppedAt: 6,
    reply: "viewer, can't post response message - response contains massping!",
    explanation: 'The result would have pinged several people in chat, so it is replaced.'
  },
  {
    label: 'A banned phrase',
    message: 'kb music',
    stoppedAt: 7,
    reply: "viewer, can't post response message - response content is banphrased!",
    explanation: 'The song title is not allowed in this channel, so the bot does not post it.'
  }
];

export default function MessagePipeline() {
  const reduceMotion = useReducedMotionSafe();
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  const scenario = SCENARIOS[scenarioIndex];
  const lastStage = scenario.stoppedAt ?? STAGES.length - 1;
  const checkedStages = reduceMotion ? lastStage + 1 : progress;
  const isDone = checkedStages > lastStage;

  useEffect(() => {
    if (isDone) return;
    const timeout = setTimeout(() => setProgress(progress + 1), STAGE_DURATION_MS);
    return () => clearTimeout(timeout);
  }, [progress, isDone]);

  const play = (index: number) => {
    setScenarioIndex(index);
    setProgress(0);
  };

  return (
    <div className="rounded-xl border border-gray-700 bg-gray-900 p-5">
      <div className="flex flex-wrap gap-2 mb-6">
        {SCENARIOS.map((item, index) => (
          <button
            key={item.label}
            type="button"
            aria-pressed={index === scenarioIndex}
            onClick={() => play(index)}
            className={`px-4 py-2 rounded-lg text-sm font-medium cursor-pointer transition-colors ${
              index === scenarioIndex
                ? 'bg-[#9146FF] text-white'
                : 'text-gray-300 hover:bg-gray-800 hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <ol className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {STAGES.map((stage, index) => {
          const isStop = index === scenario.stoppedAt && index < checkedStages;
          const isPassed = index < checkedStages && !isStop;
          const isCurrent = index === checkedStages && !isDone;
          const isSkipped = isDone && index > lastStage;

          return (
            <li
              key={stage.title}
              className={`rounded-lg border p-3.5 transition-colors duration-300 ${
                isStop
                  ? 'border-red-400 bg-red-500/10'
                  : isPassed
                    ? 'border-green-500/60 bg-green-500/10'
                    : isCurrent
                      ? 'border-[#9146FF] bg-[#9146FF]/20'
                      : 'border-gray-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`font-semibold ${isSkipped ? 'text-gray-400' : 'text-white'}`}
                >
                  {stage.title}
                </span>
                {isPassed && <FiCheck className="text-green-400" aria-label="Passed" />}
                {isStop && <FiX className="text-red-400" aria-label="Stopped here" />}
                {isSkipped && <span className="text-xs text-gray-400">not reached</span>}
              </div>
              <p className={`text-sm mt-1 ${isSkipped ? 'text-gray-400' : 'text-gray-300'}`}>
                {stage.detail}
              </p>
            </li>
          );
        })}
      </ol>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        <div className="rounded-lg bg-black/40 border border-gray-700 p-4 font-mono text-sm space-y-2 min-h-28">
          <p className="break-words">
            <span className="text-[#5cc9f5] font-semibold">viewer</span>
            <span className="text-gray-400">: </span>
            {scenario.message}
          </p>
          {isDone && scenario.reply && (
            <p className="break-words">
              <span className="text-[#b48aff] font-semibold">KsyncBot</span>
              <span className="text-gray-400">: </span>
              {scenario.reply}
            </p>
          )}
          {isDone && !scenario.reply && <p className="text-gray-400">(no reply)</p>}
        </div>
        <div className="min-h-28" aria-live="polite">
          {isDone && (
            <>
              <p className="text-gray-200">{scenario.explanation}</p>
              <button
                type="button"
                onClick={() => play(scenarioIndex)}
                className="mt-3 inline-flex items-center gap-2 text-sm text-gray-300 hover:text-white cursor-pointer"
              >
                <FiRotateCcw /> Play again
              </button>
            </>
          )}
        </div>
      </div>
      <p className="mt-4 text-xs text-gray-400">
        This is a simulation with example messages. Nothing is sent to Twitch.
      </p>
    </div>
  );
}
