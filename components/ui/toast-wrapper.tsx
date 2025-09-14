'use client';

import { createElement } from 'react';
import { ToastProvider, useToast } from '@/hooks/use-toast';
import { SimpleToaster } from './simple-toaster';

function ToastDisplayer() {
  const { toasts, removeToast } = useToast();
  return createElement(SimpleToaster, { toasts, removeToast });
}

export function ToastWrapper({ children }: { children: React.ReactNode }) {
  return createElement(
    ToastProvider,
    null,
    children,
    createElement(ToastDisplayer)
  );
}
