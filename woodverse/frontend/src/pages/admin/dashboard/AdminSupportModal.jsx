import { X } from "lucide-react";

export function AdminSupportModal({ onClose, onCreateTicket }) {
  return (
    <div className="fixed inset-0 z-30 grid place-items-center bg-black/35 px-4">
      <section className="w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-xl font-bold text-[#0F172A]">Admin Support Ticket</h3>
            <p className="mt-1 text-sm text-[#475569]">Create a platform support request for the ERP team.</p>
          </div>
          <button
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-full bg-line/50"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-3 grid gap-3">
          <label className="grid gap-2 text-sm font-medium text-muted">
            Subject
            <input
              value="Admin dashboard support request"
              readOnly
              className="min-h-11 rounded-md border border-line bg-line/50 px-3 dark:border-line/20 dark:bg-slate-800/50"
            />
          </label>
          <button
            onClick={onCreateTicket}
            className="min-h-11 rounded-md bg-[#1E3A8A] text-sm font-medium text-white transition-colors hover:bg-[#172554]"
          >
            Create Ticket
          </button>
        </div>
      </section>
    </div>
  );
}
