/** How the account dialog talks about one provider's sign-in and pasted credential. */
export interface AgentProviderCopy {
  /**
   * The sign-in where the provider's page shows a code to paste back: step one authorizes on the
   * provider's page (`title`, `instructions`, the `action` link), step two pastes its code (`paste`).
   */
  signIn: { title: string; action: string; instructions: string; paste: string; codeHint: string };
  /** A credential pasted by hand: a setup token. `hintEnd` carries its own leading space. */
  pasted: { label: string; placeholder: string; hint: string; command?: string; hintEnd?: string };
}

const COPY: Record<string, AgentProviderCopy> = {
  claude: {
    signIn: {
      title: 'Authorize Claude Code',
      action: 'Continue with Claude',
      instructions: "Sign in with your Claude account on Anthropic's page.",
      paste: 'Copy the code Anthropic shows once you authorize.',
      codeHint: 'It works once and expires after a few minutes. If the app reloads meanwhile, reopen this step and paste it all the same.',
    },
    pasted: { label: 'Claude setup token', placeholder: 'sk-ant-oat01-…', hint: 'Create it with', command: 'claude setup-token', hintEnd: ' on your machine.' },
  },
  antigravity: {
    signIn: {
      title: 'Authorize the Antigravity CLI',
      action: 'Continue with Google',
      instructions: "Sign in with your Google account to link Google's Antigravity CLI.",
      paste: 'Copy the code Google shows once you sign in.',
      codeHint: 'The code works once and expires after a few minutes. Models from Gemini, Claude and GPT-OSS, and their limits, follow your Antigravity plan.',
    },
    pasted: { label: 'Antigravity token', placeholder: 'Paste the token', hint: 'Antigravity links only with Google sign-in.' },
  },
  opencode: {
    signIn: {
      title: 'Connect OpenCode',
      action: 'Connect OpenCode',
      instructions: 'OpenCode connects with an API key.',
      paste: 'Paste the API key instead.',
      codeHint: 'Create a personal or service-account key in OpenCode Console.',
    },
    pasted: {
      label: 'OpenCode API key',
      placeholder: 'oc_sk_…',
      hint: 'Paste the oc_sk_… value, not the Console or Mooi URL. Mooi encrypts it and never exposes it again.',
    },
  },
};

const fallback = (label: string): AgentProviderCopy => ({
  signIn: {
    title: `Authorize ${label}`,
    action: `Continue with ${label}`,
    instructions: `Sign in with your ${label} account on the provider's page.`,
    paste: 'Copy the code the provider shows once you authorize.',
    codeHint: 'The code works once and expires after a few minutes.',
  },
  pasted: { label: `${label} token`, placeholder: 'Paste the token', hint: 'Paste the credential the provider gave you.' },
});

export const agentProviderCopy = (provider: string, label: string): AgentProviderCopy => COPY[provider] ?? fallback(label);
