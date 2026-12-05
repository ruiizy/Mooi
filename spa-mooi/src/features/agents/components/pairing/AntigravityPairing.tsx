import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ExternalLink, KeyRound } from 'lucide-react';
import {
  AntigravityAuthorizationError, cancelAntigravityAuthorization, completeAntigravityAuthorization,
  startAntigravityAuthorization,
} from '@/features/agents/api/antigravityApi';
import { PairingPreparing } from '@/features/agents/components/pairing/PairingPreparing';
import { PairingStep } from '@/features/agents/components/pairing/PairingStep';
import type { AgentProviderCopy } from '@/features/agents/lib/agentProviderCopy';
import type { AntigravityAuthorization } from '@/features/agents/types/AntigravityAuthorization';
import { Button } from '@/shared/components/actions/Button';
import { Alert } from '@/shared/components/feedback/Alert';
import { TextField } from '@/shared/components/forms/TextField';
import { buttonStyles } from '@/shared/styles/buttonStyles';
import { useAgentsStore } from '@/stores/agentsStore';

interface AntigravityPairingProps {
  name: string;
  copy: AgentProviderCopy['signIn'];
  onConnected: () => void;
}

/**
 * The Antigravity sign-in: the sessions API runs `agy`'s own Google sign-in, the player opens Google's
 * page in a new tab, signs in and pastes the code it shows. The attempt is cancelled when this view
 * closes before the account is linked, so no temporary sign-in outlives it.
 */
export const AntigravityPairing = ({ name, copy, onConnected }: AntigravityPairingProps) => {
  const [attempt, setAttempt] = useState<AntigravityAuthorization | null>(null);
  const [run, setRun] = useState(0);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const current = useRef<string | null>(null);

  useEffect(() => {
    let disposed = false;
    // Deferred so a development double mount never starts (and replaces) two attempts.
    const timer = setTimeout(() => void startAntigravityAuthorization(name.trim()).then((value) => {
      if (disposed) { void cancelAntigravityAuthorization(value.attemptId).catch(() => {}); return; }
      current.current = value.attemptId;
      setAttempt(value);
    }).catch((cause: Error) => { if (!disposed) setError(cause.message); }), 0);
    return () => {
      disposed = true;
      clearTimeout(timer);
      if (current.current) void cancelAntigravityAuthorization(current.current).catch(() => {});
      current.current = null;
    };
  }, [name, run]);

  const restart = () => {
    setAttempt(null);
    setError(null);
    setCode('');
    setBusy(false);
    setRun((value) => value + 1);
  };

  const connect = (event: FormEvent) => {
    event.preventDefault();
    if (!attempt || !code.trim() || busy) return;
    setBusy(true);
    setError(null);
    completeAntigravityAuthorization(attempt.attemptId, code.trim())
      .then((connection) => {
        current.current = null; // the server closed the attempt with the link
        useAgentsStore.getState().upsertConnection(connection);
        onConnected();
      })
      .catch((cause: unknown) => {
        setBusy(false);
        const status = cause instanceof AntigravityAuthorizationError ? cause.status : 0;
        // 400 and 409 leave the attempt usable; every other failure closed it on the server.
        if (status !== 400 && status !== 409) current.current = null;
        setError(cause instanceof Error ? cause.message : 'Could not link Antigravity. Try again.');
      });
  };

  if (!attempt) {
    return error ? <div className="flex flex-col gap-3">
      <Alert tone="danger">{error}</Alert>
      <Button variant="secondary" size="sm" onClick={restart}>Try again</Button>
    </div> : <PairingPreparing />;
  }

  return (
    <form onSubmit={connect} className="flex animate-fade-up flex-col gap-5">
      <PairingStep index={1} title={copy.title} description={copy.instructions}>
        <a href={attempt.authorizationUrl} target="_blank" rel="noopener noreferrer" className={buttonStyles('brand', 'lg', 'w-full')}>
          {copy.action} <ExternalLink aria-hidden className="size-4" />
        </a>
      </PairingStep>
      <PairingStep index={2} title="Paste the code" description={copy.paste}>
        <div className="flex flex-col gap-3">
          <TextField label="Authorization code" hideLabel value={code} onChange={setCode} disabled={busy} mono
            placeholder="Paste the code" autoComplete="off" autoCapitalize="none" spellCheck={false} inputMode="text" enterKeyHint="done"
            leading={<KeyRound aria-hidden className="size-4" />}
            hint={copy.codeHint} />
          {error ? <Alert tone="danger" action={busy ? undefined : <Button variant="ghost" size="sm" onClick={restart}>Start again</Button>}>
            {error}
          </Alert> : null}
          <Button type="submit" variant="primary" size="lg" fullWidth loading={busy} disabled={!code.trim()}>
            {busy ? 'Connecting…' : 'Connect account'}
          </Button>
        </div>
      </PairingStep>
    </form>
  );
};
