import { useRef, useState } from "react";

export const guestBeta = import.meta.env.VITE_GUEST_BETA !== "false";

export function BetaNotice() {
  return (
    <aside className="beta-notice" role="status">
      <strong>Football Reforged is in public beta.</strong>
      <span>
        Play without an account. Predictions and practice progress are saved on
        this device. Account sync and member features are still in development.
      </span>
      <small>Clearing browser data or changing devices can remove unbacked progress.</small>
    </aside>
  );
}

export function BetaUnavailable({ feature }: { feature: string }) {
  return (
    <div className="wrap page">
      <small>Public beta</small>
      <h1>{feature}</h1>
      <p>This account-backed feature is not available in the current beta.</p>
      <p>Guest games, fixtures and device-only practice remain available.</p>
    </div>
  );
}

type BackupRecord = { key: string; value: unknown };
type Backup = {
  format: "football-reforged-guest-progress";
  version: 1;
  exportedAt: string;
  records: BackupRecord[];
};

const isGuestKey = (key: string) =>
  key === "fr.press.v1" ||
  key.startsWith("fr.press.reveal.") ||
  (key.startsWith("fr.") && key.includes("guest"));

function validateValue(value: unknown, key: string) {
  if (key.startsWith("fr.pick.v1.guest.") && key.slice("fr.pick.v1.guest.".length).length < 1)
    throw new Error("A prediction is missing its fixture identifier.");
  const visit = (item: unknown) => {
    if (!item || typeof item !== "object") return;
    for (const [field, child] of Object.entries(item)) {
      if ((field === "home_score" || field === "away_score") &&
          (!Number.isInteger(child) || Number(child) < 0 || Number(child) > 20))
        throw new Error("A score is outside the supported 0–20 range.");
      visit(child);
    }
  };
  visit(value);
}

function readBackup(raw: unknown): Backup {
  if (!raw || typeof raw !== "object") throw new Error("Backup must be a JSON object.");
  const candidate = raw as Partial<Backup>;
  if (candidate.format !== "football-reforged-guest-progress" || candidate.version !== 1)
    throw new Error("This backup version is not supported.");
  if (!Array.isArray(candidate.records) || candidate.records.length > 5000)
    throw new Error("Backup records are invalid.");
  const records = candidate.records.map((record) => {
    if (!record || typeof record.key !== "string" || !isGuestKey(record.key))
      throw new Error("Backup contains an unsupported storage key.");
    validateValue(record.value, record.key);
    return { key: record.key, value: record.value };
  });
  return {
    format: candidate.format,
    version: 1,
    exportedAt: typeof candidate.exportedAt === "string" ? candidate.exportedAt : "",
    records,
  };
}

function currentRecords(): BackupRecord[] {
  const records: BackupRecord[] = [];
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    if (!key || !isGuestKey(key)) continue;
    const raw = localStorage.getItem(key);
    if (raw === null) continue;
    try {
      records.push({ key, value: JSON.parse(raw) });
    } catch {
      // Ignore unrelated corrupt local values rather than exporting them.
    }
  }
  return records;
}

export function GuestProgressBackup() {
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Backup>();
  const [message, setMessage] = useState("");
  function exportBackup() {
    const backup: Backup = {
      format: "football-reforged-guest-progress",
      version: 1,
      exportedAt: new Date().toISOString(),
      records: currentRecords(),
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "football-reforged-guest-progress.json";
    link.click();
    URL.revokeObjectURL(url);
    setMessage(`${backup.records.length} device records exported.`);
  }
  async function inspect(file: File) {
    try {
      setPending(readBackup(JSON.parse(await file.text())));
      setMessage("Backup validated. Review the records before importing.");
    } catch (error) {
      setPending(undefined);
      setMessage(error instanceof Error ? error.message : "Backup could not be read.");
    }
  }
  function importBackup() {
    if (!pending) return;
    let added = 0;
    for (const record of pending.records) {
      if (localStorage.getItem(record.key) !== null) continue;
      localStorage.setItem(record.key, JSON.stringify(record.value));
      added += 1;
    }
    setPending(undefined);
    setMessage(`${added} records imported. Existing device records were kept.`);
  }
  return (
    <section className="beta-backup" aria-labelledby="guest-backup-title">
      <h2 id="guest-backup-title">Back up device progress</h2>
      <p>Export local predictions and practice records to move them to another browser. No passwords, sessions or account data are included.</p>
      <div className="paths">
        <button className="primary" type="button" onClick={exportBackup}>Export backup</button>
        <button className="more" type="button" onClick={() => input.current?.click()}>Import backup</button>
        <input ref={input} hidden type="file" accept="application/json,.json" onChange={(event) => { const file = event.target.files?.[0]; if (file) void inspect(file); event.target.value = ""; }} />
      </div>
      {pending && (
        <div role="dialog" aria-label="Review guest backup">
          <p>{pending.records.length} records found from {pending.exportedAt || "an unknown export date"}.</p>
          <button className="primary" type="button" onClick={importBackup}>Merge records</button>
          <button className="more" type="button" onClick={() => setPending(undefined)}>Cancel</button>
        </div>
      )}
      <p role="status">{message}</p>
    </section>
  );
}
