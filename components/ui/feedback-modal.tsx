"use client";

import React from "react";
import { CheckCircle, XCircle, Info } from "lucide-react";

type ModalType = "success" | "error" | "info" | "warning";

interface FeedbackModalProps {
  open: boolean;
  type?: ModalType;
  title?: string;
  message?: React.ReactNode;
  confirmText?: string;
  onClose?: () => void;
}

export default function FeedbackModal({
  open,
  type = "success",
  title,
  message,
  confirmText = "ຕົກລົງ",
  onClose,
}: FeedbackModalProps) {
  if (!open) return null;

  const styles = {
    success: {
      iconWrap: "bg-green-50",
      icon: "text-green-600",
      button: "bg-green-600 hover:bg-green-700",
    },
    error: {
      iconWrap: "bg-red-50",
      icon: "text-red-600",
      button: "bg-red-600 hover:bg-red-700",
    },
    warning: {
      iconWrap: "bg-yellow-50",
      icon: "text-yellow-600",
      button: "bg-yellow-600 hover:bg-yellow-700",
    },
    info: {
      iconWrap: "bg-blue-50",
      icon: "text-blue-600",
      button: "bg-blue-600 hover:bg-blue-700",
    },
  } as const;

  const Icon = type === "success" ? CheckCircle : type === "error" ? XCircle : Info;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 bg-white rounded-lg shadow-xl max-w-sm w-full p-6 text-center">
        <div className={`mx-auto mb-4 w-12 h-12 rounded-full flex items-center justify-center ${styles[type].iconWrap}`}> 
          <Icon className={`w-7 h-7 ${styles[type].icon}`} />
        </div>
        {title && <h3 className="text-lg font-semibold mb-2">{title}</h3>}
        {message && <div className="text-sm text-gray-700 mb-6">{message}</div>}
        <button
          type="button"
          className={`inline-flex items-center justify-center rounded-md px-4 py-2 font-medium text-white ${styles[type].button} active:scale-95 transition`}
          onClick={onClose}
        >
          {confirmText}
        </button>
      </div>
    </div>
  );
}
