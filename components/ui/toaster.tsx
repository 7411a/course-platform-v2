'use client';

import * as React from "react"
import { createPortal } from "react-dom"
import { Toast, ToastClose, ToastDescription, ToastTitle } from "./toast"
import { CheckCircle, AlertCircle, X, Info } from "lucide-react"

export interface ToastData {
  id: string
  title?: string
  description?: string
  variant?: 'default' | 'destructive' | 'success'
  duration?: number
}

interface ToasterProps {
  toasts: ToastData[]
  removeToast: (id: string) => void
}

export function Toaster({ toasts, removeToast }: ToasterProps) {
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) return null

  const getIcon = (variant?: string) => {
    switch (variant) {
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-600" />
      case 'destructive':
        return <AlertCircle className="h-5 w-5 text-red-600" />
      default:
        return <Info className="h-5 w-5 text-blue-600" />
    }
  }

  return createPortal(
    <div className="fixed top-4 right-4 z-[100] flex max-h-screen w-full flex-col space-y-2 md:max-w-[420px]">
      {toasts.map((toast) => (
        <ToastItem
          key={toast.id}
          toast={toast}
          removeToast={removeToast}
          icon={getIcon(toast.variant)}
        />
      ))}
    </div>,
    document.body
  )
}

function ToastItem({ toast, removeToast, icon }: { 
  toast: ToastData
  removeToast: (id: string) => void 
  icon: React.ReactNode
}) {
  React.useEffect(() => {
    const timer = setTimeout(() => {
      removeToast(toast.id)
    }, toast.duration || 5000)

    return () => clearTimeout(timer)
  }, [toast.id, toast.duration, removeToast])

  return (
    <Toast
      variant={toast.variant}
      className="group/toast relative mb-2 flex w-full items-start space-x-3 overflow-hidden rounded-lg border bg-white p-4 shadow-lg animate-in slide-in-from-top-full duration-300"
      onClose={() => removeToast(toast.id)}
    >
      <div className="flex-shrink-0">
        {icon}
      </div>
      <div className="flex-1 space-y-1">
        {toast.title && (
          <ToastTitle className="text-sm font-semibold leading-none tracking-tight">
            {toast.title}
          </ToastTitle>
        )}
        {toast.description && (
          <ToastDescription className="text-sm text-muted-foreground">
            {toast.description}
          </ToastDescription>
        )}
      </div>
      <ToastClose 
        onClick={() => removeToast(toast.id)}
        className="opacity-100 hover:opacity-70"
      />
    </Toast>
  )
}
