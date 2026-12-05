import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, MessagesSquare } from 'lucide-react';
import { ChatMessageItem } from './ChatMessageItem';
import { PermissionRequestCard } from './PermissionRequestCard';
import { QuestionCard } from './QuestionCard';
import { WorkingStatus } from './WorkingStatus';
import { visibleEntries } from '@/features/sessions/lib/transcript/visibleEntries';
import type { AgentCapabilities } from '@/features/sessions/types/AgentCapabilities';
import type { SessionPendingRequest } from '@/features/sessions/types/SessionPendingRequest';
import type { TranscriptEntry } from '@/features/sessions/types/TranscriptEntry';
import { Pending } from '@/shared/components/feedback/Pending';
import { Spinner } from '@/shared/components/feedback/Spinner';
import { keyboardMotion } from '@/shared/viewport/keyboardMotion';

const LIST_CLASS = 'mx-auto w-full max-w-3xl space-y-7 sm:space-y-9';

const INTRO = {
  loading: { title: 'Loading conversation…', description: 'Restoring the messages in this session.' },
  working: { title: 'Processing your message…', description: 'Describe an idea, ask about your code, or work through a change together.' },
  idle: { title: 'What shall we build?', description: 'Describe an idea, ask about your code, or work through a change together.' },
} as const;

/** The conversation before its first message: restoring it, the first one on its way, or an invitation. */
const ChatIntro = ({ state }: { state: keyof typeof INTRO }) => (
  <li data-settle className="relative isolate flex min-h-48 animate-fade-up flex-col items-center justify-center py-8 text-center sm:py-14">
    <span className="relative flex size-14 items-center justify-center rounded-2xl border border-line bg-surface text-brand shadow-raised">
      <span aria-hidden className="absolute -inset-6 -z-10 rounded-full bg-[radial-gradient(circle,var(--glow-a),transparent_70%)]" />
      {state === 'idle' ? <MessagesSquare className="size-6" /> : <Spinner className="size-6" />}
    </span>
    <h2 className="mt-6 text-title text-ink">{INTRO[state].title}</h2>
    <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-muted">{INTRO[state].description}</p>
  </li>
);

interface ChatMessageListProps {
  sessionId: string;
  entries: TranscriptEntry[];
  pending: SessionPendingRequest[];
  provider: string;
  providerLabel: string;
  capabilities: AgentCapabilities;
  working: boolean;
  /** False until the stream replayed the whole history, so the conversation arrives at once. */
  loaded: boolean;
  busy: boolean;
  editableToolInput: boolean;
  onAllowPermission: (requestId: string, updatedInput?: Record<string, unknown>) => void;
  onDenyPermission: (requestId: string, message?: string) => void;
  onAnswerQuestion: (requestId: string, answers: Record<string, string | string[]>) => void;
}

export const ChatMessageList = ({
  sessionId,
  entries,
  pending,
  provider,
  providerLabel,
  capabilities,
  working,
  loaded,
  busy,
  editableToolInput,
  onAllowPermission,
  onDenyPermission,
  onAnswerQuestion,
}: ChatMessageListProps) => {
  const listRef = useRef<HTMLDivElement>(null);
  const [content, setContent] = useState<HTMLUListElement | null>(null);
  const pinned = useRef(true);
  const [showLatest, setShowLatest] = useState(false);
  const shown = useMemo(() => visibleEntries(entries, working, capabilities.thinking), [entries, working, capabilities.thinking]);
  const hasStreamingAssistant = shown.some((entry) => entry.kind === 'assistant' && entry.streaming);
  // A question or approval hands the turn to the user: the agent's activity block settles meanwhile.
  const agentBusy = working && pending.length === 0;

  const pinToEnd = useCallback(() => {
    const list = listRef.current;
    if (list && pinned.current) list.scrollTop = list.scrollHeight;
  }, []);

  // Before paint, so a new message never shows a frame above the end.
  useLayoutEffect(() => pinToEnd(), [pinToEnd, entries, pending, working]);

  // The conversation mounts already at its end, before its messages settle in: the cascade measures
  // the last messages, which are the ones in view.
  const attachContent = useCallback((node: HTMLUListElement | null) => {
    setContent(node);
    if (node) pinToEnd();
  }, [pinToEnd]);

  useEffect(() => {
    const list = listRef.current;
    if (!list || !content) return;
    let lastHeight = list.clientHeight;
    // Runs before paint: when the keyboard (or anything else) resizes the conversation, its bottom edge
    // stays where it was, so the messages shift with the composer instead of being covered or redrawn.
    const observer = new ResizeObserver(() => {
      const delta = lastHeight - list.clientHeight;
      lastHeight = list.clientHeight;
      const before = list.scrollTop;
      if (pinned.current) list.scrollTop = list.scrollHeight;
      else if (delta !== 0) list.scrollTop += delta;
      // A keyboard move: the messages slide with the composer instead of jumping ahead of it.
      if (delta !== 0) keyboardMotion.follow(content, list.scrollTop - before);
    });
    observer.observe(list);
    observer.observe(content);
    return () => observer.disconnect();
  }, [content]);

  const latest = () => {
    pinned.current = true;
    setShowLatest(false);
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  };

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div ref={listRef} aria-label="Conversation history" tabIndex={0}
        onScroll={() => {
          const list = listRef.current;
          if (!list) return;
          pinned.current = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
          setShowLatest(!pinned.current);
        }}
        data-settle-viewport className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-6 sm:px-8 sm:py-8">
        <Pending pending={!loaded} placeholder={<ul className={LIST_CLASS}><ChatIntro state="loading" /></ul>}>
          {() => <ul ref={attachContent} className={LIST_CLASS}>
            {shown.length === 0 && pending.length === 0 ? <ChatIntro state={working ? 'working' : 'idle'} /> : <>
              {shown.map((entry) => <ChatMessageItem key={entry.id} sessionId={sessionId} entry={entry} provider={provider} providerLabel={providerLabel} capabilities={capabilities}
                live={agentBusy && entry.kind === 'assistant' && entry.streaming} />)}
              {agentBusy && !hasStreamingAssistant ? (
                <li data-settle className="animate-fade-up sm:pl-11">
                  <WorkingStatus label="Thinking" />
                </li>
              ) : null}
              {pending.map((request) => (
                <li data-settle key={`pending-${request.requestId}`} aria-label={request.kind === 'question' ? 'Pending question' : 'Pending permission'}>
                  {request.kind === 'permission' ? (
                    <PermissionRequestCard
                      request={request}
                      editable={editableToolInput}
                      busy={busy}
                      onAllow={onAllowPermission}
                      onDeny={onDenyPermission}
                    />
                  ) : (
                    <QuestionCard request={request} busy={busy} onAnswer={onAnswerQuestion} />
                  )}
                </li>
              ))}
            </>}
          </ul>}
        </Pending>
      </div>
      {showLatest ? <button type="button" onClick={latest} data-keyboard-dock className="absolute bottom-3 left-1/2 flex min-h-10 -translate-x-1/2 animate-fade-up items-center gap-2 rounded-full border border-line bg-surface/90 px-4 text-footnote font-medium text-ink shadow-pop backdrop-blur-md transition-transform hover-device:hover:-translate-y-0.5 active:scale-95"><ArrowDown className="size-4" />Latest messages</button> : null}
    </div>
  );
};
