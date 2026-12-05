import { useEffect, useState, type FormEvent } from 'react';
import { ExternalLink, KeyRound } from 'lucide-react';
import { completeAgentAuthorization, startAgentAuthorization } from '@/features/agents/api/agentsApi';
import { PairingPreparing } from '@/features/agents/components/pairing/PairingPreparing';
import { PairingStep } from '@/features/agents/components/pairing/PairingStep';
import type { AgentProviderCopy } from '@/features/agents/lib/agentProviderCopy';
import type { AgentAuthorizationResponse } from '@/features/agents/types/AgentAuthorizationResponse';
import { Button } from '@/shared/components/actions/Button';
import { Alert } from '@/shared/components/feedback/Alert';
import { TextField } from '@/shared/components/forms/TextField';
import { buttonStyles } from '@/shared/styles/buttonStyles';
import { useAgentsStore } from '@/stores/agentsStore';

interface AuthorizationCodePairingProps {
  provider: string;
  name: string;
  /** How this provider's sign-in reads (see `agentProviderCopy`). */
  copy: AgentProviderCopy['signIn'];
  /** Signs this existing account in again instead of adding one. */
  connectionId?: string;
  onConnected: () => void;
}

/**
 * A provider sign-in that ends on the provider's own page showing a code to paste back here: the
 * Claude Code sign-in (Anthropic's page), since that client only redirects there. The code is
 * redeemed by the API with the state it signed, so this component never handles a token.
 */
export const AuthorizationCodePairing = ({ provider, name, copy, connectionId, onConnected }: AuthorizationCodePairingProps) => {
  const [attempt, setAttempt] = useState<AgentAuthorizationResponse | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let disposed = false;
    startAgentAuthorization(provider)
      .then((value) => { if (!disposed) setAttempt(value); })
      .catch((cause: Error) => { if (!disposed) setError(cause.message); });
    return () => { disposed = true; };
  }, [provider]);

  const connect = (event: FormEvent) => {
    event.preventDefault();
    if (!attempt || !code.trim() || busy) return;
    setBusy(true);
    setError(null);
    completeAgentAuthorization(provider, code.trim(), attempt.state, name, connectionId)
      .then((connection) => {
        useAgentsStore.getState().upsertConnection(connection);
        onConnected();
      })
      .catch((cause: Error) => {
        setBusy(false);
        setError(cause.message);
      });
  };

  if (!attempt) {
    return error ? <Alert tone="danger">{error}</Alert> : <PairingPreparing />;
  }

  return (
    <form onSubmit={connect} className="flex animate-fade-up flex-col gap-5">
      <PairingStep index={1} title={copy.title} description={copy.instructions}>
        <a href={attempt.authorizeUrl} target="_blank" rel="noopener noreferrer" className={buttonStyles('brand', 'lg', 'w-full')}>
          {copy.action} <ExternalLink aria-hidden className="size-4" />
        </a>
      </PairingStep>
      <PairingStep index={2} title="Paste the code" description={copy.paste}>
        <div className="flex flex-col gap-3">
          <TextField label="Authorization code" hideLabel value={code} onChange={setCode} disabled={busy} mono
            placeholder="Paste the code" autoComplete="off" autoCapitalize="none" spellCheck={false} inputMode="text" enterKeyHint="done"
            leading={<KeyRound aria-hidden className="size-4" />}
            hint={copy.codeHint} />
          {error ? <Alert tone="danger">{error}</Alert> : null}
          <Button type="submit" variant="primary" size="lg" fullWidth loading={busy} disabled={!code.trim()}>
            {busy ? 'Connecting…' : 'Connect account'}
          </Button>
        </div>
      </PairingStep>
    </form>
  );
};
