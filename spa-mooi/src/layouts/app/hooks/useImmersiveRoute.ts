import { useMatches } from '@tanstack/react-router';

/** True when the current screen is a full-screen tool that owns its header (`staticData.immersive`). */
export const useImmersiveRoute = (): boolean =>
  useMatches({ select: (matches) => matches.some((match) => match.staticData.immersive === true) });
