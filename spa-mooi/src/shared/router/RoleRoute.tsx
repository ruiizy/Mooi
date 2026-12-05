import { Navigate, Outlet } from '@tanstack/react-router';
import { ROUTES } from '@/app/routes';
import type { PlayerRole } from '@/features/auth/types/PlayerRole';
import type { SectionRoute } from '@/layouts/app/types/AppNavLink';
import { useAuthStore } from '@/stores/authStore';

interface RoleRouteProps {
  role: PlayerRole;
  redirectTo?: SectionRoute;
}

export const RoleRoute = ({ role, redirectTo = ROUTES.projects }: RoleRouteProps) => {
  const player = useAuthStore((state) => state.player);

  if (!player) {
    return <Navigate to={ROUTES.login} replace />;
  }

  if (player.role !== role) {
    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
};
