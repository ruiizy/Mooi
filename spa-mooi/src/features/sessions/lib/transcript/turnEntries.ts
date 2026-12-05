import { isSubagentTool } from '@/features/sessions/lib/isSubagentTool';
import { newSubagent } from '@/features/sessions/lib/newSubagent';
import { resolveStepIn } from '@/features/sessions/lib/resolveStepIn';
import { settleTurnBlocks } from '@/features/sessions/lib/settleTurnBlocks';
import { updateSubagentIn } from '@/features/sessions/lib/updateSubagentIn';
import { withBlockText } from '@/features/sessions/lib/withBlockText';
import type { ImageAttachment } from '@/features/sessions/types/ImageAttachment';
import type { OpenedSession } from '@/features/sessions/types/OpenedSession';
import type { TranscriptBlock } from '@/features/sessions/types/TranscriptBlock';
import type { TranscriptEntry } from '@/features/sessions/types/TranscriptEntry';
import type { TranscriptStep } from '@/features/sessions/types/TranscriptStep';
import type { TranscriptSubagent } from '@/features/sessions/types/TranscriptSubagent';

/*
 * Immutable updates of the assistant turn entries. An `assistant` entry spans a whole turn: every
 * block of the turn appends to whichever entry is last in `entries` while still `streaming`, so
 * only that entry (and the array) changes identity — every other row keeps its reference and its
 * memoised render while the turn streams. Work a delegated agent does (`parentToolUseId`) nests
 * inside its delegation block instead, wherever that sits, so it never mixes with the main agent's.
 */

type AssistantEntry = Extract<TranscriptEntry, { kind: 'assistant' }>;

export const isOpenAssistantEntry = (entry: TranscriptEntry | undefined): entry is AssistantEntry =>
  entry !== undefined && entry.kind === 'assistant' && entry.streaming;

export const newTurnEntry = (seq: number, at: string, blocks: TranscriptBlock[]): AssistantEntry => ({
  id: `turn-${seq}`,
  kind: 'assistant',
  at,
  streaming: true,
  blocks,
  result: null,
});

const replaceLast = (entries: TranscriptEntry[], entry: TranscriptEntry): TranscriptEntry[] => [...entries.slice(0, -1), entry];

/** Closes the currently open turn, if any — a no-op when the last entry is not an open assistant one. */
export const closeOpenEntry = (entries: TranscriptEntry[], patch: Partial<AssistantEntry> = {}): TranscriptEntry[] => {
  const last = entries[entries.length - 1];
  if (!isOpenAssistantEntry(last)) return entries;

  return replaceLast(entries, { ...last, streaming: false, blocks: settleTurnBlocks(last.blocks), ...patch });
};

/** Applies `update` to the open turn's blocks, starting a new turn when none is open and the result is not empty. */
const withOpenTurn = (
  entries: TranscriptEntry[],
  seq: number,
  at: string,
  update: (blocks: TranscriptBlock[]) => TranscriptBlock[],
): TranscriptEntry[] => {
  const last = entries[entries.length - 1];
  if (isOpenAssistantEntry(last)) {
    const blocks = update(last.blocks);
    return blocks === last.blocks ? entries : replaceLast(entries, { ...last, blocks });
  }
  const blocks = update([]);
  return blocks.length ? [...entries, newTurnEntry(seq, at, blocks)] : entries;
};

/**
 * Applies `update` to the delegation with `toolUseId` in any turn — a detached agent keeps
 * reporting after its turn closed. Null when the delegation is unknown (e.g. trimmed history).
 */
export const withSubagent = (
  entries: TranscriptEntry[],
  toolUseId: string,
  update: (subagent: TranscriptSubagent) => TranscriptSubagent,
): TranscriptEntry[] | null => {
  for (let index = entries.length - 1; index >= 0; index -= 1) {
    const entry = entries[index];
    if (entry.kind !== 'assistant') continue;
    const blocks = updateSubagentIn(entry.blocks, toolUseId, update);
    if (blocks) return entries.map((item, position) => (position === index ? { ...entry, blocks } : item));
  }
  return null;
};

/**
 * Routes a block change into the delegation that produced it (`parent`, its `toolUseId`); without a
 * known parent it lands on the open turn.
 */
const withBlocks = (
  entries: TranscriptEntry[],
  seq: number,
  at: string,
  parent: string | null,
  update: (blocks: TranscriptBlock[]) => TranscriptBlock[],
): TranscriptEntry[] => (parent ? withSubagent(entries, parent, (subagent) => ({ ...subagent,
  status: subagent.status === 'started' ? 'working' : subagent.status, blocks: update(subagent.blocks) })) : null)
  ?? withOpenTurn(entries, seq, at, update);

/**
 * Appends (`*.delta`) or replaces (`*.message`, the SDK's authoritative final text) one text or
 * thinking block on the open turn — or on the delegation `parent` names — starting a new turn entry
 * when none is open.
 */
export const withTextBlock = (
  entries: TranscriptEntry[],
  seq: number,
  at: string,
  blockKind: 'text' | 'thinking',
  messageId: string,
  text: string,
  mode: 'append' | 'replace',
  parent: string | null = null,
): TranscriptEntry[] => withBlocks(entries, seq, at, parent, (blocks) => withBlockText(blocks, blockKind, messageId, text, mode));

/** A tool call: a delegation to another agent, or an ordinary step. Never added twice. */
const withToolBlock = (blocks: TranscriptBlock[], step: TranscriptStep): TranscriptBlock[] => {
  const exists = blocks.some((block) => (block.kind === 'step' && block.step.toolUseId === step.toolUseId)
    || (block.kind === 'subagent' && block.subagent.toolUseId === step.toolUseId));
  if (exists) return blocks;
  return [...blocks, isSubagentTool(step.name)
    ? { kind: 'subagent', subagent: newSubagent(step.toolUseId, step.title, step.input) }
    : { kind: 'step', step }];
};

export const withStepBlock = (entries: TranscriptEntry[], seq: number, at: string, step: TranscriptStep, parent: string | null = null): TranscriptEntry[] =>
  withBlocks(entries, seq, at, parent, (blocks) => withToolBlock(blocks, step));

/** A session the agent opened shows where it happened: inside the open turn, or as a turn of its own. */
export const withOpenedSessionBlock = (entries: TranscriptEntry[], seq: number, at: string, opened: OpenedSession): TranscriptEntry[] => {
  const block: TranscriptBlock = { kind: 'session', id: `${seq}`, opened };
  const last = entries[entries.length - 1];
  if (isOpenAssistantEntry(last)) return replaceLast(entries, { ...last, blocks: [...last.blocks, block] });
  return [...entries, { ...newTurnEntry(seq, at, [block]), streaming: false }];
};

/**
 * Finds the step (or delegation) by `toolUseId` — searching every turn and delegation, not just the
 * open turn, since a slow tool can still be resolving after its turn has otherwise moved on.
 */
export const withResolvedStep = (
  entries: TranscriptEntry[],
  toolUseId: string,
  status: 'done' | 'failed',
  summary: string,
  images: ImageAttachment[],
): TranscriptEntry[] => {
  for (let index = entries.length - 1; index >= 0; index -= 1) {
    const entry = entries[index];
    if (entry.kind !== 'assistant') continue;
    const blocks = resolveStepIn(entry.blocks, toolUseId, { isError: status === 'failed', summary, images });
    if (blocks) return entries.map((item, position) => (position === index ? { ...entry, blocks } : item));
  }
  return entries;
};
