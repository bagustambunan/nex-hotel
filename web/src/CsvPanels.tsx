import { useState } from "react";
import { httpsCallable } from "firebase/functions";
import { functions } from "./firebase";
import { buildPayoutCsv, latestApprovedMonth } from "./lib/buildPayoutCsv";
import { csvReason } from "./lib/csvReason";
import { errorMessage } from "./lib/errorMessage";
import type { Campaign, Submission } from "./types";

type RowError = { line: number; reason: string };
type ImportResult = { imported: number; errors: RowError[] };

const importCreators = httpsCallable<{ csv: string }, ImportResult>(functions, "importCreators");

export function ImportCreators() {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState("");

  async function run() {
    if (!file) return;
    setBusy(true);
    setError("");
    setResult(null);
    try {
      setResult((await importCreators({ csv: await file.text() })).data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h2>Import creators</h2>
      <div className="row">
        <input type="file" accept=".csv,text/csv" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <button disabled={!file || busy} onClick={run}>
          {busy ? "Importing..." : "Import"}
        </button>
      </div>
      {error && <p className="error">{error}</p>}
      {result && (
        <>
          <p>
            Imported {result.imported}, skipped {result.errors.length}.
          </p>
          {result.errors.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th>Line</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {result.errors.map((e) => (
                  <tr key={e.line}>
                    <td>{e.line}</td>
                    <td>{csvReason(e.reason)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </section>
  );
}

export function ExportPayout({ submissions, campaigns }: { submissions: Submission[]; campaigns: Campaign[] }) {
  // empty = not picked yet, fall back to the newest month that has something to pay
  const [picked, setPicked] = useState("");
  const month = picked || latestApprovedMonth(submissions) || new Date().toISOString().slice(0, 7);
  const [message, setMessage] = useState("");

  function exportCsv() {
    const { csv, count } = buildPayoutCsv(submissions, campaigns, month);
    if (count === 0) return setMessage(`No approved submissions in ${month}.`);

    setMessage("");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `payout-${month}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section>
      <h2>Export payout</h2>
      <div className="row">
        <input type="month" value={month} onChange={(e) => setPicked(e.target.value)} />
        <button disabled={!month} onClick={exportCsv}>
          Export CSV
        </button>
      </div>
      {message && <p className="note">{message}</p>}
    </section>
  );
}
