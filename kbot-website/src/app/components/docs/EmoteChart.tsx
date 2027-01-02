'use client';

import { useEffect, useState } from 'react';

const MONTHS_SHOWN = 12;
const MAX_RECORDS = 1000;
const SUGGESTED_CHANNELS = ['nymn', 'pajlada', 'forsen'];

const SERIES = [
  { key: 'added', label: 'Added', color: '#3987e5' },
  { key: 'removed', label: 'Removed', color: '#d95926' }
] as const;

const PLOT = { width: 760, height: 260, left: 44, right: 8, top: 16, bottom: 28 };
const BAR_GAP = 2;
const MAX_BAR_WIDTH = 24;

interface MonthData {
  key: string;
  label: string;
  added: number;
  removed: number;
}

interface ChartData {
  channel: string;
  months: MonthData[];
  isTruncated: boolean;
}

function getRecentMonths(): MonthData[] {
  const now = new Date();
  return Array.from({ length: MONTHS_SHOWN }, (_, index) => {
    const date = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - MONTHS_SHOWN + 1 + index, 1)
    );
    return {
      key: date.toISOString().slice(0, 7),
      label: date.toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC'
      }),
      added: 0,
      removed: 0
    };
  });
}

async function fetchChartData(channel: string): Promise<ChartData> {
  const months = getRecentMonths();
  const byKey = new Map(months.map(month => [month.key, month]));

  const truncated = await Promise.all(
    SERIES.map(async ({ key }) => {
      const response = await fetch(
        `/api/emotes?search=${encodeURIComponent(channel)}&limit=${MAX_RECORDS}&view=${key}`
      );
      if (!response.ok) throw new Error(`Emote request failed: ${response.status}`);
      const { emotes } = (await response.json()) as { emotes: { date: string | null }[] };

      for (const { date } of emotes) {
        const month = date && byKey.get(date.slice(0, 7));
        if (month) month[key]++;
      }

      const oldestDate = emotes.at(-1)?.date;
      return (
        emotes.length === MAX_RECORDS &&
        !!oldestDate &&
        oldestDate.slice(0, 7) >= months[0].key
      );
    })
  );

  return { channel, months, isTruncated: truncated.some(Boolean) };
}

/** Rounds up to 1, 2 or 5 times a power of ten, so that axis ticks are clean whole numbers. */
function getTickStep(maximum: number): number {
  const rawStep = Math.max(1, maximum / 4);
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  return [1, 2, 5, 10].map(n => n * magnitude).find(n => n >= rawStep)!;
}

/** Column with a rounded top and a square base */
function getBarPath(x: number, y: number, width: number, height: number): string {
  const r = Math.min(4, height, width / 2);
  return `M${x},${y + height} V${y + r} Q${x},${y} ${x + r},${y} H${x + width - r} Q${x + width},${y} ${x + width},${y + r} V${y + height} Z`;
}

export default function EmoteChart() {
  const [channel, setChannel] = useState(SUGGESTED_CHANNELS[0]);
  const [data, setData] = useState<ChartData | null>(null);
  const [failedChannel, setFailedChannel] = useState<string | null>(null);
  const [activeMonth, setActiveMonth] = useState<number | null>(null);

  useEffect(() => {
    let isCurrent = true;
    fetchChartData(channel)
      .then(result => {
        if (!isCurrent) return;
        setData(result);
        setFailedChannel(null);
      })
      .catch(error => {
        console.error('Error fetching emote history:', error);
        if (isCurrent) setFailedChannel(channel);
      });
    return () => {
      isCurrent = false;
    };
  }, [channel]);

  const isLoading = data?.channel !== channel && failedChannel !== channel;
  const months = data?.months ?? [];
  const maximum = Math.max(1, ...months.flatMap(month => [month.added, month.removed]));
  const tickStep = getTickStep(maximum);
  const tickCount = Math.ceil(maximum / tickStep);
  const axisMaximum = tickStep * tickCount;

  const plotHeight = PLOT.height - PLOT.top - PLOT.bottom;
  const bandWidth = (PLOT.width - PLOT.left - PLOT.right) / MONTHS_SHOWN;
  const barWidth = Math.min(MAX_BAR_WIDTH, bandWidth * 0.34);
  const getY = (value: number) => PLOT.top + plotHeight * (1 - value / axisMaximum);
  const active = activeMonth === null ? null : months[activeMonth];

  return (
    <div className="rounded-xl border border-gray-700 bg-gray-900 p-5">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div>
          <h3 className="text-lg font-semibold text-white">Emote changes per month</h3>
          <p className="text-sm text-gray-300">
            Channel {channel}, last {MONTHS_SHOWN} months, all providers
          </p>
        </div>
        <div className="flex gap-2">
          {SUGGESTED_CHANNELS.map(name => (
            <button
              key={name}
              type="button"
              aria-pressed={name === channel}
              onClick={() => {
                setChannel(name);
                setFailedChannel(null);
                setActiveMonth(null);
              }}
              className={`px-4 py-2 rounded-lg text-sm cursor-pointer transition-colors ${
                name === channel
                  ? 'bg-[#9146FF] text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-gray-300 min-h-6">
        <div className="flex gap-5">
          {SERIES.map(({ key, label, color }) => (
            <span key={key} className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: color }} />
              {label}
            </span>
          ))}
        </div>
        <span aria-live="polite">
          {active
            ? `${active.label}: ${active.added} added, ${active.removed} removed`
            : 'Hover or tap a month for exact numbers'}
        </span>
      </div>

      {failedChannel === channel ? (
        <p className="py-20 text-center text-gray-300">
          The emote history could not be loaded. Try again in a moment.
        </p>
      ) : !data ? (
        <p className="py-20 text-center text-gray-300">Loading emote history…</p>
      ) : (
        <>
          <div
            className={`overflow-x-auto transition-opacity ${isLoading ? 'opacity-40' : ''}`}
            aria-busy={isLoading}
          >
            <svg
              viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
              className="w-full min-w-[620px]"
              role="img"
              aria-label="Column chart of emotes added and removed per month. The same numbers are in the table below."
              onMouseLeave={() => setActiveMonth(null)}
            >
              {Array.from({ length: tickCount + 1 }, (_, index) => {
                const value = index * tickStep;
                return (
                  <g key={value}>
                    <line
                      x1={PLOT.left}
                      x2={PLOT.width - PLOT.right}
                      y1={getY(value)}
                      y2={getY(value)}
                      stroke="#2b3544"
                    />
                    <text
                      x={PLOT.left - 8}
                      y={getY(value) + 4}
                      textAnchor="end"
                      fontSize={12}
                      fill="#c3cad5"
                    >
                      {value.toLocaleString('en-US')}
                    </text>
                  </g>
                );
              })}

              {months.map((month, index) => {
                const bandX = PLOT.left + index * bandWidth;
                const firstBarX = bandX + bandWidth / 2 - barWidth - BAR_GAP / 2;
                return (
                  <g key={month.key}>
                    {SERIES.map(({ key, color }, seriesIndex) => {
                      const value = month[key];
                      if (!value) return null;
                      return (
                        <path
                          key={key}
                          d={getBarPath(
                            firstBarX + seriesIndex * (barWidth + BAR_GAP),
                            getY(value),
                            barWidth,
                            getY(0) - getY(value)
                          )}
                          fill={color}
                          opacity={activeMonth === null || activeMonth === index ? 1 : 0.4}
                        />
                      );
                    })}
                    <text
                      x={bandX + bandWidth / 2}
                      y={PLOT.height - 8}
                      textAnchor="middle"
                      fontSize={12}
                      fill="#c3cad5"
                    >
                      {month.label.split(' ')[0]}
                    </text>
                    <rect
                      x={bandX}
                      y={PLOT.top}
                      width={bandWidth}
                      height={PLOT.height - PLOT.top}
                      fill="transparent"
                      onMouseEnter={() => setActiveMonth(index)}
                      onClick={() => setActiveMonth(index)}
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          {data.isTruncated && (
            <p className="text-xs text-gray-300 mt-2">
              Only the newest {MAX_RECORDS.toLocaleString('en-US')} records of each kind are
              counted, so older months may be incomplete.
            </p>
          )}

          <details className="mt-4 text-sm text-gray-300">
            <summary className="cursor-pointer hover:text-white">Show as table</summary>
            <table className="mt-3 w-full max-w-md text-left tabular-nums">
              <thead className="text-gray-400">
                <tr>
                  <th className="py-1 font-medium">Month</th>
                  <th className="py-1 font-medium text-right">Added</th>
                  <th className="py-1 font-medium text-right">Removed</th>
                </tr>
              </thead>
              <tbody>
                {months.map(month => (
                  <tr key={month.key} className="border-t border-gray-800">
                    <td className="py-1">{month.label}</td>
                    <td className="py-1 text-right">{month.added}</td>
                    <td className="py-1 text-right">{month.removed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}
    </div>
  );
}
