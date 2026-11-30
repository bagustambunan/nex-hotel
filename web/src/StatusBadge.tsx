import { useI18n } from "./i18n/context";
import type { Submission } from "./types";

export function StatusBadge({ s }: { s: Submission }) {
  const { t } = useI18n();
  return (
    <>
      <span className={`badge ${s.status}`}>{t(`status.${s.status}`)}</span>
      {s.reason && <div className="note">{s.reason}</div>}
    </>
  );
}

export const VideoLink = ({ url }: { url: string }) => (
  <a className="link" href={url} target="_blank" rel="noreferrer">
    {url}
  </a>
);
