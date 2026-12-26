import type JSZip from "jszip";
import type { KontaktSlot } from "./kontakt";
import type { KontaktRoute } from "./kontakt-routing";

export type TrackType =
  | "audio"
  | "instrument"
  | "automation"
  | "folder"
  | "bus"
  | "fx"
  | "unknown";

export interface S1Part {
  /** Display-only example content; never enable export. */
  readOnlyDemo?: boolean;
  clipId: string | null;
  name: string;
  /** arrangement position, in beats */
  start: number | null;
  /** part length, in beats */
  length: number | null;
  /** content offset inside the source clip, in beats */
  offset: number;
  timeFormat: number;
  /** notes decoded from the referenced .musicx */
  notes: NoteEvent[];
  noteCount: number;
  mediaPath: string | null;
  element: Element;
}

export interface S1AudioEvent {
  clipId: string | null;
  /** Saved event name, or the source sample filename when unnamed. */
  name: string;
  eventName: string;
  sampleName: string;
  path: string | null;
  /** Arrangement position and duration normalized to quarter-note beats. */
  start: number | null;
  length: number | null;
  /** Source offset in the original event timeFormat (0 = seconds, 2 = beats). */
  offset: number;
  timeFormat: number;
  /** Start is stored in the track's unit, independently of the event length. */
  positionTimeFormat: number;
}

export interface S1Track {
  readOnlyDemo?: boolean;
  id: string;
  name: string;
  type: TrackType;
  mediaType: string | null;
  color: string | null;
  channelId: string | null;
  parentFolderId: string | null;
  element: Element;
  parts: S1Part[];
  audioEvents: S1AudioEvent[];
  audioFiles: { clipId: string | null; eventName: string; name: string; path: string | null }[];
  instrument: string | null;
  /** Per track: several tracks can point to the same rack. */
  kontaktRoute?: KontaktRoute;
  plugins: PluginRef[];
  inserts: PluginRef[];
  sends: PluginRef[];
  depth: number;
}

export interface PluginRef {
  name: string;
  vendor?: string | null;
  category?: string | null;
  subCategory?: string | null;
  native?: boolean;
  format?: "instrument" | "effect" | "unknown";
  preset?: string | null;
  presetPath?: string | null;
  presetNames?: string[];
  /** Full saved instance, never filtered or mutated by a track's MIDI route. */
  kontaktSlots?: KontaktSlot[];
  kontaktPartial?: boolean;
  presetSource?: string | null;
  presetNote?: string;
  /** Set only from a validated NI EncryptionItem, not from a failed decoder. */
  presetEncrypted?: boolean;
  /** Set only when the validated Kontakt state contains no loaded instruments. */
  presetEmpty?: boolean;
  /** Archived instrument state attached to a track already rendered to audio. */
  savedBeforeTransform?: boolean;
}

export interface TempoChange { beat: number; bpm: number; curveType: number; raw: Record<string,string> }
export interface MeterChange { beat: number; numerator: number; denominator: number }

export interface ProjectVersion {
  /** Canonical product family, independent of PreSonus/Fender branding. */
  softwareName: string | null;
  /** Exact numeric application version saved by the generating application. */
  softwareVersion: string | null;
  /** Internal document format version, not an application major version. */
  formatVersion: string | null;
  rawGenerator: string | null;
}

export interface S1Song {
  /** Bundled display-only example, without a source archive. */
  readOnlyDemo?: boolean;
  fileName: string;
  zipEntries: string[];
  tracks: S1Track[];
  folders: S1Track[];
  plugins: PluginRef[];
  /** Individual synth instances without a confirmed track link; omitted by older demos. */
  unassignedKontakt?: PluginRef[];
  tempo: number | null;
  tempoMap: TempoChange[];
  meterMap: MeterChange[];
  timeSignature: string | null;
  /** mediaID -> media:/// path from mediapool.xml */
  mediaPool: Map<string, string>;
  songTitle: string | null;
  artwork: string | null;
  metadata: Record<string, string>;
  projectVersion: ProjectVersion;
  warnings: string[];
  xmlDocs: Record<string, Document>;
  zip: JSZip;
}

export interface NoteEvent {
  pitch: number;
  velocity: number;
  start: number;
  length: number;
}
