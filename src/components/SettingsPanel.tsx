"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { StudentForm } from "@/components/StudentForm";
import { karachiDate } from "@/lib/dates";
import { createBackup, deleteAll, parseBackup, restoreBackup, type ParsedBackup } from "@/lib/storage";
import type { Student } from "@/lib/types";
import { useStored } from "@/lib/useStored";

type Message = { kind: "good" | "bad"; text: string };
type BackupData = Extract<ParsedBackup, { ok: true }>["data"];

const NOT_SAVED = "The browser could not save this change permanently. It will be lost when you close this tab.";

export function SettingsPanel() {
  const student = useStored("student");
  if (student === undefined) {
    return (
      <p role="status" className="card">
        Loading…
      </p>
    );
  }
  return (
    <>
      <Details student={student} />
      <Backup hasData={student !== null} />
      <Restore hasData={student !== null} />
      <DeleteData />
    </>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section className="card space-y-4" aria-labelledby={id}>
      <h2 id={id} className="text-xl font-bold text-olive-dark">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Status({ message }: { message: Message | null }) {
  return (
    <p
      role="status"
      className={message ? `font-medium ${message.kind === "good" ? "text-good" : "text-bad"}` : "sr-only"}
    >
      {message && `${message.kind === "good" ? "✓" : "✕ Error:"} ${message.text}`}
    </p>
  );
}

function Details({ student }: { student: Student | null }) {
  const [message, setMessage] = useState<Message | null>(null);
  return (
    <Section id="details" title="Your details">
      {student ? (
        <>
          <StudentForm
            // A restored backup must refill the form.
            key={JSON.stringify(student)}
            student={student}
            submitLabel="Save details"
            onSaved={() => setMessage({ kind: "good", text: "Details saved." })}
          />
          <p className="text-sm">
            If you change programme, your old attempts are kept and new tests use the new programme.
          </p>
        </>
      ) : (
        <p>
          No details are saved in this browser.{" "}
          <Link href="/" className="font-semibold text-olive-dark underline">
            Add your details
          </Link>
        </p>
      )}
      <Status message={student ? message : null} />
    </Section>
  );
}

function Backup({ hasData }: { hasData: boolean }) {
  const [message, setMessage] = useState<Message | null>(null);

  function download() {
    const url = URL.createObjectURL(new Blob([createBackup()], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `nsct-prep-backup-${karachiDate()}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    // Some mobile browsers start the download a moment later.
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setMessage({ kind: "good", text: "Backup file created. Check your downloads." });
  }

  return (
    <Section id="backup" title="Download backup">
      <p>
        Your progress is saved only in this browser. Clearing browser data removes it, so keep a backup
        file.
      </p>
      {hasData ? (
        <button type="button" className="btn btn-secondary" onClick={download}>
          Download backup
        </button>
      ) : (
        <p>There is nothing to back up yet.</p>
      )}
      <Status message={hasData ? message : null} />
    </Section>
  );
}

function Restore({ hasData }: { hasData: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [pending, setPending] = useState<BackupData | null>(null);

  function restore(data: BackupData) {
    const saved = restoreBackup(data);
    setPending(null);
    setMessage(
      saved
        ? { kind: "good", text: `Backup restored for ${data.student.name}.` }
        : { kind: "bad", text: NOT_SAVED },
    );
  }

  async function choose(event: React.ChangeEvent<HTMLInputElement>) {
    const field = event.target;
    const file = field.files?.[0];
    if (!file) return;
    setMessage(null);
    setPending(null);
    let text: string;
    try {
      text = await file.text();
    } catch {
      setMessage({ kind: "bad", text: "This file could not be read." });
      return;
    } finally {
      // Lets the student choose the same file again.
      field.value = "";
    }
    const backup = parseBackup(text);
    if (!backup.ok) setMessage({ kind: "bad", text: backup.error });
    else if (hasData) setPending(backup.data);
    else restore(backup.data);
  }

  return (
    <Section id="restore" title="Restore backup">
      <p>Choose a backup file that you downloaded from NSCT Prep.</p>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        onChange={choose}
        className="hidden"
        aria-label="Backup file"
      />
      {pending ? (
        <Confirm
          text={`Replace everything saved in this browser with the backup for ${pending.student.name}? This cannot be undone.`}
          action="Yes, replace my data"
          onConfirm={() => restore(pending)}
          onCancel={() => setPending(null)}
        />
      ) : (
        <button type="button" className="btn btn-secondary" onClick={() => input.current?.click()}>
          Choose backup file
        </button>
      )}
      <Status message={message} />
    </Section>
  );
}

function DeleteData() {
  const [asking, setAsking] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

  function remove() {
    const saved = deleteAll();
    setAsking(false);
    setMessage(saved ? { kind: "good", text: "All your data was deleted." } : { kind: "bad", text: NOT_SAVED });
  }

  return (
    <Section id="delete" title="Delete my data">
      <p>This removes your details, attempts and progress from this browser.</p>
      {asking ? (
        <Confirm
          text="Delete everything? This cannot be undone unless you have a backup file."
          action="Yes, delete my data"
          onConfirm={remove}
          onCancel={() => setAsking(false)}
        />
      ) : (
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => {
            setMessage(null);
            setAsking(true);
          }}
        >
          Delete my data
        </button>
      )}
      <Status message={message} />
    </Section>
  );
}

type ConfirmProps = { text: string; action: string; onConfirm: () => void; onCancel: () => void };

function Confirm({ text, action, onConfirm, onCancel }: ConfirmProps) {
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
