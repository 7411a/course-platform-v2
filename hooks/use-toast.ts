'use client';

import { useState, useCallback, createContext, useContext, createElement } from 'react';

interface ToastData {
  id: string;
  title?: string;
  description?: string;
  variant?: 'default' | 'destructive' | 'success';
  duration?: number;
}

interface ToastContextType {
  toasts: ToastData[];
  addToast: (toast: Omit<ToastData, 'id'>) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

// Simple Toast Provider without JSX
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastData[]>([]);

  const addToast = useCallback((toast: Omit<ToastData, 'id'>) => {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
    setToasts((prev) => [...prev, { ...toast, id }]);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const value = { toasts, addToast, removeToast };

  return createElement(
    ToastContext.Provider,
    { value },
    children
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  
  if (!context) {
    // Fallback ໄປໃຊ້ alert ຖ້າ context ບໍ່ພ້ອມ
    return {
      toast: (options: {
        title?: string;
        description?: string;
        variant?: 'default' | 'destructive' | 'success';
        duration?: number;
      }) => {
        const message = `${options.title || ''}${options.description ? '\n' + options.description : ''}`;
        alert(message);
      },
      toasts: [],
      removeToast: () => {}
    };
  }

  const toast = useCallback(
    (options: {
      title?: string;
      description?: string;
      variant?: 'default' | 'destructive' | 'success';
      duration?: number;
    }) => {
      // Auto-detect variant based on content if not specified
      let variant = options.variant;
      if (!variant) {
        const title = options.title?.toLowerCase() || '';
        if (title.includes('error') || title.includes('fail') || 
            title.includes('ຜິດພາດ') || title.includes('ລົ້ມເຫຼວ')) {
          variant = 'destructive';
        } else if (title.includes('success') || title.includes('ສຳເລັດ') || 
                   title.includes('completed') || title.includes('ບັນທຶກ')) {
          variant = 'success';
        } else {
          variant = 'default';
        }
      }

      context.addToast({
        title: options.title,
        description: options.description,
        variant,
        duration: options.duration || 5000
      });
    },
    [context]
  );

  return {
    toast,
    toasts: context.toasts,
    removeToast: context.removeToast
  };
}
