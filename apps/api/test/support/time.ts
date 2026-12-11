const UNIT_MS = { s: 1_000, m: 60_000, h: 3_600_000, d: 86_400_000 } as const;

/** Parses durations such as '2h', '30m', '-1m' or '7d' into milliseconds. */
export function duration(text: string): number {
  const match = /^(-?\d+)([smhd])$/.exec(text);
  if (!match) throw new Error(`Unrecognised duration "${text}"`);
  return Number(match[1]) * UNIT_MS[match[2] as keyof typeof UNIT_MS];
}

export function shift(from: Date, text: string): Date {
  return new Date(from.getTime() + duration(text));
}
