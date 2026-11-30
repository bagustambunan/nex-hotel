import { useEffect, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { ExportPayout, ImportCreators } from "./CsvPanels";
import { db, functions } from "./firebase";
import { useI18n } from "./i18n/context";
import type { Key } from "./i18n/en";
import { errorKey } from "./lib/errorKey";
import type { Campaign, Status, Submission } from "./types";

const STATUSES: Status[] = ["pending", "approved", "rejected", "paid"];

export default function OpsPage() {
  const { t } = useI18n();
  const [submissions, setSubmissions] = useState<Submission[] | null>(null); // null = loading
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loadError, setLoadError] = useState("");
  const [status, setStatus] = useState("pending");
  const [campaignId, setCampaignId] = useState("all");

  // live listeners: the table updates when another ops user or a creator changes data
  useEffect(
    () =>
      onSnapshot(
        collection(db, "submissions"),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Submission);
          list.sort((a, b) => (a.createdAt?.toMillis() ?? 0) - (b.createdAt?.toMillis() ?? 0)); // oldest first
          setSubmissions(list);
          setLoadError("");
        },
        (err) => setLoadError(err.message),
      ),
    [],
  );

  useEffect(
    () =>
      onSnapshot(collection(db, "campaigns"), (snap) =>
        setCampaigns(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Campaign)),
      ),
    [],
  );

  // error lives here, not in the row: the row can be filtered out after its status changes
  const [actionError, setActionError] = useState<Key | null>(null);

  // shortcut: filters run in the browser, no pagination. fine for a small dataset, move to queries when it grows
  const rows = (submissions ?? []).filter(
    (s) => (status === "all" || s.status === status) && (campaignId === "all" || s.campaignId === campaignId),
  );
  const titleOf = (id: string) => campaigns.find((c) => c.id === id)?.title ?? id;

  return (
    <>
      <h2>{t("ops.heading")}</h2>
      <div className="row">
        <label>
          {t("filter.status")}{" "}
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">{t("filter.all")}</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`status.${s}`)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("filter.campaign")}{" "}
          <select value={campaignId} onChange={(e) => setCampaignId(e.target.value)}>
            <option value="all">{t("filter.all")}</option>
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
      </div>

      {actionError && <p className="error">{t(actionError)}</p>}

      {loadError ? (
        <p className="error">{t("ops.listError", { message: loadError })}</p>
      ) : submissions === null ? (
        <p className="note">{t("app.loading")}</p>
      ) : rows.length === 0 ? (
        <p className="note">{t("ops.empty")}</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>{t("table.campaign")}</th>
              <th>{t("table.creator")}</th>
              <th>{t("table.link")}</th>
              <th>{t("table.status")}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <SubmissionRow key={s.id} s={s} title={titleOf(s.campaignId)} onDone={setActionError} />
            ))}
          </tbody>
        </table>
      )}

      {/* wait for the data, otherwise the export would see an empty list */}
      {submissions && <ExportPayout submissions={submissions} campaigns={campaigns} />}
      <ImportCreators />
    </>
  );
}

type RowProps = { s: Submission; title: string; onDone: (error: Key | null) => void };

function SubmissionRow({ s, title, onDone }: RowProps) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");

  async function call(name: "reviewSubmission" | "markPaid", data: object) {
    setBusy(true);
    try {
      await httpsCallable(functions, name)({ id: s.id, ...data });
      setRejecting(false);
      onDone(null);
    } catch (err) {
      onDone(errorKey(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <tr>
      <td>{title}</td>
      <td>{s.creatorId}</td>
      <td>{s.tiktokUrl}</td>
      <td>
        {t(`status.${s.status}`)}
        {s.reason && <div className="note">{s.reason}</div>}
      </td>
      <td>
        {s.status === "pending" && !rejecting && (
          <div className="row">
            <button disabled={busy} onClick={() => call("reviewSubmission", { decision: "approve" })}>
              {t("ops.approve")}
            </button>
            <button disabled={busy} onClick={() => setRejecting(true)}>
              {t("ops.reject")}
            </button>
          </div>
        )}
        {s.status === "pending" && rejecting && (
          <div className="row">
            <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("ops.reasonPlaceholder")} />
            <button
              disabled={busy || !reason.trim()}
              onClick={() => call("reviewSubmission", { decision: "reject", reason })}
            >
              {t("ops.confirmReject")}
            </button>
            <button disabled={busy} onClick={() => setRejecting(false)}>
              {t("ops.cancel")}
            </button>
          </div>
        )}
        {s.status === "approved" && (
          <button disabled={busy} onClick={() => call("markPaid", {})}>
            {t("ops.markPaid")}
          </button>
        )}
      </td>
    </tr>
  );
}
