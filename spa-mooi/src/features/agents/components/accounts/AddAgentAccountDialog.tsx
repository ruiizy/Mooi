import { useState, type FormEvent } from 'react';
import { KeyRound } from 'lucide-react';
import { AntigravityPairing } from '@/features/agents/components/pairing/AntigravityPairing';
import { AuthorizationCodePairing } from '@/features/agents/components/pairing/AuthorizationCodePairing';
import { CodexPairing } from '@/features/agents/components/pairing/CodexPairing';
import { agentProviderCopy } from '@/features/agents/lib/agentProviderCopy';
import type { AgentProvider } from '@/features/agents/types/AgentProvider';
import { Button } from '@/shared/components/actions/Button';
import { Alert } from '@/shared/components/feedback/Alert';
import { TextField } from '@/shared/components/forms/TextField';
import { SegmentedControl } from '@/shared/components/navigation/SegmentedControl';
import { Dialog } from '@/shared/components/overlays/dialog/Dialog';

interface AddAgentAccountDialogProps {
  providers: AgentProvider[];
  busy: boolean;
  actionError: string | null;
  onClose: () => void;
  onConnected: () => void;
  onConnectToken: (provider: string, token: string, name: string) => Promise<boolean>;
}

const FORM_ID = 'add-agent-account';

/**
 * Whether a provider links by pasting a credential: an API key (OpenCode), or a setup token as the
 * fallback for a provider whose sign-in is off (it is deprecated). The others sign in through their own flow.
 */
const pastes = (provider: AgentProvider | undefined) =>
  !!provider && !provider.oauthEnabled
    && (provider.modes.includes('setup_token') || provider.modes.includes('api_key'));

/**
 * Names a new account and links it: through the provider's own sign-in (Claude OAuth, Codex device
 * code, Antigravity's Google sign-in) on a second step, or with a pasted credential (an OpenCode API
 * key, or a setup token where operators turned sign-in off).
 */
export const AddAgentAccountDialog = ({ providers, busy, actionError, onClose, onConnected, onConnectToken }: AddAgentAccountDialogProps) => {
  const [title, setTitle] = useState('');
  const [providerId, setProviderId] = useState(providers.length === 1 ? providers[0].id : '');
  const [token, setToken] = useState('');
  const [pairing, setPairing] = useState(false);
  const provider = providers.find((entry) => entry.id === providerId);
  const copy = provider ? agentProviderCopy(provider.id, provider.label) : null;
  const isCodex = Boolean(provider?.modes.includes('device_oauth'));
  const isAntigravity = Boolean(provider?.modes.includes('agent_oauth'));
  const signsIn = Boolean(provider) && !pastes(provider);
  const name = title.trim();
  const ready = Boolean(provider && name && (signsIn || token.trim()));
  const connected = () => { onConnected(); onClose(); };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!provider || !ready || busy) return;
    if (signsIn) {
      setPairing(true);
      return;
    }
    void onConnectToken(provider.id, token.trim(), name).then((success) => { if (success) onClose(); });
  };

  return (
    <Dialog open onClose={onClose} dismissible={!busy}
      title={pairing && provider ? `Sign in with ${provider.label}` : 'Add agent account'}
      description={pairing ? `Linking “${name}”.` : 'Name the account and choose its provider.'}
      footer={pairing ? (
        <Button variant="ghost" onClick={() => setPairing(false)} disabled={busy}>Back</Button>
      ) : (
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant="brand" type="submit" form={FORM_ID} loading={busy} disabled={!ready}>
            {signsIn ? 'Continue to sign-in' : 'Connect account'}
          </Button>
        </>
      )}>
      {pairing && provider && copy ? (
        isCodex ? <CodexPairing name={name} onConnected={connected} />
          : isAntigravity ? <AntigravityPairing name={name} copy={copy.signIn} onConnected={connected} />
            : <AuthorizationCodePairing provider={provider.id} name={name} copy={copy.signIn} onConnected={connected} />
      ) : (
        <form id={FORM_ID} onSubmit={submit} className="flex flex-col gap-5">
          <TextField label="Account title" value={title} onChange={setTitle} maxLength={100} required
            placeholder="e.g. Claude Ana or OpenCode work" autoComplete="off" enterKeyHint="next" autoCapitalize="words" />
          {providers.length > 1 ? (
            <div className="flex min-w-0 flex-col gap-2">
              <span id="add-agent-provider" className="text-footnote font-medium text-ink-muted">Provider</span>
              <SegmentedControl labelledBy="add-agent-provider" value={providerId} className="w-full"
                items={providers.map((entry) => ({ id: entry.id, label: entry.label }))}
                onChange={(id) => { setProviderId(id); setToken(''); }} />
            </div>
          ) : null}
          {provider && copy && !signsIn ? (
            <TextField label={copy.pasted.label} type="password" value={token} onChange={setToken} mono
              placeholder={copy.pasted.placeholder} autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="done"
              leading={<KeyRound aria-hidden className="size-4" />}
              hint={<>{copy.pasted.hint}{copy.pasted.command ? <> <code className="font-mono">{copy.pasted.command}</code></> : null}{copy.pasted.hintEnd}</>} />
          ) : null}
          {actionError ? <Alert tone="danger">{actionError}</Alert> : null}
        </form>
      )}
    </Dialog>
  );
};
