import { RouterProvider } from '@tanstack/react-router';
import { router } from '@/app/router';
import { useAuthStorageSync } from '@/features/auth/hooks/useAuthStorageSync';
import { Toaster } from '@/shared/components/feedback/toast/Toaster';
import { useAppViewport } from '@/shared/viewport/useAppViewport';
import { useApplyTheme } from '@/shared/hooks/useApplyTheme';
import { useNativeTouchGuards } from '@/shared/hooks/useNativeTouchGuards';

export const App = () => {
  useApplyTheme();
  useAppViewport();
  useNativeTouchGuards();
  useAuthStorageSync();

  return (
    <>
      <RouterProvider router={router} />
      <Toaster />
    </>
  );
};
