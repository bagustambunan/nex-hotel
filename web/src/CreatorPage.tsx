import { useEffect, useState, type FormEvent } from "react";
import { addDoc, collection, getDocs, onSnapshot, query, serverTimestamp, where } from "firebase/firestore";
import { db } from "./firebase";
import { useI18n } from "./i18n/context";
import type { Key } from "./i18n/en";
import { errorKey } from "./lib/errorKey";
import { isTikTokUrl } from "./lib/validateTikTokUrl";
import { StatusBadge, VideoLink } from "./StatusBadge";
import type { Campaign, Submission } from "./types";

export default function CreatorPage({ uid }: { uid: string }) {
  const { lang, t } = useI18n();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [campaignId, setCampaignId] = useState("");
  const [url, setUrl] = useState("");
  // a key, not text, so the message follows the language toggle
  const [formError, setFormError] = useState<Key | null>(null);
  const [saving, setSaving] = useState(false);

  const [submissions, setSubmissions] = useState<Submission[] | null>(null); // null = loading
  const [listError, setListError] = useState("");

  useEffect(() => {
    getDocs(query(collection(db, "campaigns"), where("status", "==", "open")))
      .then((snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Campaign);
        setCampaigns(list);
        setCampaignId((current) => current || list[0]?.id || "");
      })
      .catch(() => setFormError("creator.campaignsError"));
  }, []);

  useEffect(
    () =>
      // the where() is required: rules only allow reading your own submissions
      onSnapshot(
        query(collection(db, "submissions"), where("creatorId", "==", uid)),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Submission);
          // sort here so we do not need a composite index
          // createdAt is null in the first local snapshot, before the server sets it
          list.sort((a, b) => (b.createdAt?.toMillis() ?? Infinity) - (a.createdAt?.toMillis() ?? Infinity));
          setSubmissions(list);
        },
        (err) => setListError(err.message),
      ),
    [uid],
  );

  async function submit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!campaignId) return setFormError("creator.pickCampaign");
    if (!isTikTokUrl(url)) return setFormError("creator.invalidUrl");

    setSaving(true);
    try {
      await addDoc(collection(db, "submissions"), {
        campaignId,
        creatorId: uid,
        tiktokUrl: url.trim(),
        status: "pending",
        createdAt: serverTimestamp(),
      });
      setUrl("");
    } catch (err) {
      setFormError(errorKey(err));
    } finally {
      setSaving(false);
    }
  }

  const titleOf = (id: string) => campaigns.find((c) => c.id === id)?.title ?? id;

  return (
    <>
      <section className="card">
        <h2>{t("creator.heading")}</h2>
        <form onSubmit={submit} className="row">
          <select value={campaignId} onChange={(e) => setCampaignId(e.target.value)}>
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={t("creator.urlPlaceholder")}
            className="grow"
          />
          <button className="primary" disabled={saving}>
            {saving ? t("creator.submitting") : t("creator.submit")}
          </button>
        </form>
        {formError && <p className="error">{t(formError)}</p>}
      </section>

      <section className="card">
        <h2>{t("creator.mine")}</h2>
        {listError ? (
          <p className="error">{t("creator.listError", { message: listError })}</p>
        ) : submissions === null ? (
          <p className="note">{t("app.loading")}</p>
        ) : submissions.length === 0 ? (
          <p className="note">{t("creator.empty")}</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>{t("table.campaign")}</th>
                <th>{t("table.link")}</th>
                <th>{t("table.status")}</th>
                <th>{t("table.submitted")}</th>
              </tr>
            </thead>
            <tbody>
              {submissions.map((s) => (
                <tr key={s.id}>
                  <td>{titleOf(s.campaignId)}</td>
                  <td>
                    <VideoLink url={s.tiktokUrl} />
                  </td>
                  <td>
                    <StatusBadge s={s} />
                  </td>
                  <td>{s.createdAt?.toDate().toLocaleString(lang === "th" ? "th-TH" : "en-GB") ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
