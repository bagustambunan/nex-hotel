import { useEffect, useState, type FormEvent } from "react";
import { addDoc, collection, getDocs, onSnapshot, query, serverTimestamp, where } from "firebase/firestore";
import { db } from "./firebase";
import { isTikTokUrl } from "./lib/validateTikTokUrl";
import type { Campaign, Submission } from "./types";

export default function CreatorPage({ uid }: { uid: string }) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [campaignId, setCampaignId] = useState("");
  const [url, setUrl] = useState("");
  const [formError, setFormError] = useState("");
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
      .catch(() => setFormError("Could not load campaigns."));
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
    setFormError("");
    if (!campaignId) return setFormError("Pick a campaign.");
    if (!isTikTokUrl(url)) return setFormError("Enter a TikTok video link.");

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
      setFormError(`Could not submit: ${(err as Error).message}`);
    } finally {
      setSaving(false);
    }
  }

  const titleOf = (id: string) => campaigns.find((c) => c.id === id)?.title ?? id;

  return (
    <>
      <h2>Submit a video</h2>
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
          placeholder="https://www.tiktok.com/@you/video/123"
          size={45}
        />
        <button disabled={saving}>{saving ? "Submitting..." : "Submit"}</button>
      </form>
      {formError && <p className="error">{formError}</p>}

      <h2>My submissions</h2>
      {listError ? (
        <p className="error">Could not load submissions: {listError}</p>
      ) : submissions === null ? (
        <p className="note">Loading...</p>
      ) : submissions.length === 0 ? (
        <p className="note">No submissions yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Campaign</th>
              <th>Link</th>
              <th>Status</th>
              <th>Submitted</th>
            </tr>
          </thead>
          <tbody>
            {submissions.map((s) => (
              <tr key={s.id}>
                <td>{titleOf(s.campaignId)}</td>
                <td>{s.tiktokUrl}</td>
                <td>
                  {s.status}
                  {s.reason && <div className="note">{s.reason}</div>}
                </td>
                <td>{s.createdAt?.toDate().toLocaleString() ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
