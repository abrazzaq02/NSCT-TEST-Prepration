"use client";

type ConfirmProps = { text: string; action: string; onConfirm: () => void; onCancel: () => void };

export function Confirm({ text, action, onConfirm, onCancel }: ConfirmProps) {
  return (
    <div role="group" aria-label="Please confirm" className="space-y-3 rounded-xl border-2 border-bad p-4">
      <p role="alert" className="font-semibold break-words">
        {text}
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-secondary" onClick={onCancel} autoFocus>
          Cancel
        </button>
        <button type="button" className="btn btn-danger" onClick={onConfirm}>
          {action}
        </button>
      </div>
    </div>
  );
}
