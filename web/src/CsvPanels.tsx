import { useState } from "react";
import { httpsCallable } from "firebase/functions";
import { functions } from "./firebase";
import { useI18n } from "./i18n/context";
import type { Key } from "./i18n/en";
import { buildPayoutCsv, latestApprovedMonth } from "./lib/buildPayoutCsv";
import { csvReason } from "./lib/csvReason";
import { errorKey } from "./lib/errorKey";
import type { Campaign, Submission } from "./types";

type RowError = { line: number; reason: string };
type ImportResult = { imported: number; errors: RowError[] };

const importCreators = httpsCallable<{ csv: string }, ImportResult>(functions, "importCreators");

export function ImportCreators() {
  const { t } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<Key | null>(null);

  async function run() {
    if (!file) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      setResult((await importCreators({ csv: await file.text() })).data);
    } catch (err) {
      setError(errorKey(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card">
      <div className="row">
        <input type="file" accept=".csv,text/csv" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <button className="primary" disabled={!file || busy} onClick={run}>
          {busy ? t("import.busy") : t("import.button")}
        </button>
      </div>
      {error && <p className="error">{t(error)}</p>}
      {result && (
        <>
          <p className="row">
            <span className="badge imported">{t("import.imported", { count: result.imported })}</span>
            <span className="badge skipped">{t("import.skipped", { count: result.errors.length })}</span>
          </p>
          {result.errors.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th>{t("table.line")}</th>
                  <th>{t("table.reason")}</th>
                </tr>
              </thead>
              <tbody>
                {result.errors.map((e) => (
                  <tr key={e.line}>
                    <td>{e.line}</td>
                    <td>{csvReason(e.reason, t)}</td>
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
  const { t } = useI18n();
  // empty = not picked yet, fall back to the newest month that has something to pay
  const [picked, setPicked] = useState("");
  const month = picked || latestApprovedMonth(submissions) || new Date().toISOString().slice(0, 7);
  const [emptyMonth, setEmptyMonth] = useState(""); // month that had nothing to export

  function exportCsv() {
    const { csv, count } = buildPayoutCsv(submissions, campaigns, month);
    if (count === 0) return setEmptyMonth(month);

    setEmptyMonth("");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `payout-${month}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="card">
      <div className="row">
        <input type="month" value={month} onChange={(e) => setPicked(e.target.value)} />
        <button className="primary" disabled={!month} onClick={exportCsv}>
          {t("export.button")}
        </button>
      </div>
      {emptyMonth && <p className="note">{t("export.empty", { month: emptyMonth })}</p>}
    </section>
  );
}
