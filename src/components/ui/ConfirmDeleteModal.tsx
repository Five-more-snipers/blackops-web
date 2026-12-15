"use client";

import { AlertTriangle, Loader2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";

interface ConfirmDeleteModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  loading: boolean;
  itemLabel: string;
  itemCode: string;
  warningText?: string;
}

export function ConfirmDeleteModal({
  open,
  onClose,
  onConfirm,
  loading,
  itemLabel,
  itemCode,
  warningText,
}: ConfirmDeleteModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Confirm Deletion"
      subtitle={itemCode}
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-lg border border-red-900/50 bg-red-950/30 p-3 text-sm text-red-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          <div className="space-y-1">
            <p>
              Are you sure you want to delete{" "}
              <span className="font-semibold text-white">{itemLabel}</span>{" "}
              (<span className="font-mono text-xs">{itemCode}</span>)?
            </p>
            {warningText && (
              <p className="text-xs text-red-300/80">{warningText}</p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-red-500 disabled:opacity-50"
          >
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Delete Permanently
          </button>
        </div>
      </div>
    </Modal>
  );
}
