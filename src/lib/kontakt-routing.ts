import type { KontaktSlot } from './kontakt';

export type KontaktRoute = {
  /** Only explicitly addressed tracks can claim an automatic match. */
  source: 'destination' | 'rack' | 'archive' | 'manual' | 'unassigned';
  channel: number | null;
  /** Slot indices, not positions in the (possibly sparse) array. */
  matches: number[];
  incomplete: boolean;
};

export function channelLabel(channel: number): string {
  if (channel === 0) return 'Omni';
  return 'ABCD'[Math.floor((channel - 1) / 16)] + String((channel - 1) % 16 + 1);
}

/** Only consider explicit output metadata on the channel or its own destination.
 * MusicInput00 means the first event input, NOT MIDI channel 1. RecordUnit,
 * instrumentOut, track labels and nested processors do not select a channel.
 * Numeric channel fields are provisional (schema tests, not host-verified).
 */
export function readMidiDestination(owner: Element, destination: Element): number | null {
  const target = destination.getAttribute('objectID')?.split('/') ?? [];
  const ports = new Set<number>(), channels = new Set<number>();
  if (target.length > 1) {
    const port = target.length === 2 && /^MusicInput0([0-3])$/.exec(target[1]);
    if (!port) return null;
    ports.add(Number(port[1]));
  }
  for (const el of [owner, destination]) {
    for (const key of ['midiPort', 'outputPort', 'midiPortIndex']) {
      const value = el.getAttribute(key);
      if (value === null) continue;
      if (/^[A-D]$/i.test(value)) ports.add('ABCD'.indexOf(value.toUpperCase()));
      else if (key.endsWith('Index') && /^[0-3]$/.test(value)) ports.add(Number(value));
      else return null;
    }
    for (const key of ['midiChannel', 'outputChannel', 'midiChannelIndex', 'outputChannelIndex']) {
      const value = el.getAttribute(key);
      if (value === null) continue;
      const explicit = /^([A-D])([1-9]|1[0-6])$/i.exec(value);
      if (key.endsWith('Index')) {
        if (!/^(?:[0-9]|1[0-5])$/.test(value)) return null;
        channels.add(Number(value) + 1);
      } else if (explicit) {
        ports.add('ABCD'.indexOf(explicit[1].toUpperCase()));
        channels.add(Number(explicit[2]));
      } else if (/^(?:[1-9]|1[0-6])$/.test(value)) channels.add(Number(value));
      else return null;
    }
  }
  if (channels.size !== 1 || ports.size !== 1) return null;
  return [...ports][0] * 16 + [...channels][0];
}

export function matchKontakt(slots: KontaktSlot[], source: KontaktRoute['source'],
  channel: number | null, partial = false): KontaktRoute {
  const addressed = source === 'destination' || source === 'manual';
  const valid = channel !== null && Number.isInteger(channel) && channel >= 1 && channel <= 64;
  const selected = addressed && valid ? channel : null;
  const incomplete = partial || slots.some(s => s.channel === null);
  // Omni can be identified without knowing the transmitting channel. If
  // another slot might also respond, do not turn that into a unique match.
  const matches = addressed && !incomplete && (selected !== null || slots.every(s => s.channel === 0))
    ? slots.filter(s => s.channel === 0 || s.channel === selected).map(s => s.index) : [];
  return { source, channel: selected, matches, incomplete };
}
