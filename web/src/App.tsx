import { useEffect, useState } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth } from "./firebase";
import CreatorPage from "./CreatorPage";
import OpsPage from "./OpsPage";
import { OPS_TABS, type OpsTab } from "./types";
import { useI18n } from "./i18n/context";
import type { Key } from "./i18n/en";

// emulator users from data/seed.json, all share one password
const DEMO_USERS: { label: Key; email: string }[] = [
  { label: "app.userCreatorA", email: "a@example.com" },
  { label: "app.userCreatorB", email: "b@example.com" },
  { label: "app.userOps", email: "ops@example.com" },
];

type Session = { uid: string; email: string; isOps: boolean };

export default function App() {
  const { lang, setLang, t } = useI18n();
  // undefined = still checking, null = signed out
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [loginError, setLoginError] = useState(false);
  const [tab, setTab] = useState<OpsTab>("ops");

  useEffect(
    () =>
      onAuthStateChanged(auth, async (user) => {
        if (!user) return setSession(null);
        const token = await user.getIdTokenResult();
        setSession({ uid: user.uid, email: user.email ?? "", isOps: token.claims.ops === true });
      }),
    [],
  );

  async function login(email: string) {
    setLoginError(false);
    try {
      await signInWithEmailAndPassword(auth, email, "password123");
    } catch {
      setLoginError(true);
    }
  }

  const toggleLang = <button onClick={() => setLang(lang === "en" ? "th" : "en")}>{t("app.toggle")}</button>;

  if (session === undefined) return <p className="note">{t("app.loading")}</p>;

  if (session === null) {
    return (
      <>
        <header className="top">
          <div className="bar">
            <span className="logo">Nex</span>
            <span className="spacer" />
            {toggleLang}
          </div>
        </header>
        <main>
          <div className="card login">
            <h1>{t("app.title")}</h1>
            <p className="note">{t("app.signInAs")}</p>
            <div className="stack">
              {DEMO_USERS.map((u) => (
                <button key={u.email} onClick={() => login(u.email)}>
                  {t(u.label)}
                </button>
              ))}
            </div>
            {loginError && <p className="error">{t("app.loginFailed")}</p>}
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <header className="top">
        <div className="bar">
          <span className="logo">Nex</span>
          {session.isOps && (
            <nav className="tabs">
              {OPS_TABS.map((k) => (
                <button key={k} className={`tab ${tab === k ? "on" : ""}`} onClick={() => setTab(k)}>
                  {t(`${k}.heading`)}
                </button>
              ))}
            </nav>
          )}
          <span className="who">{session.email}</span>
          {toggleLang}
          <button onClick={() => signOut(auth)}>{t("app.signOut")}</button>
        </div>
      </header>
      <main>{session.isOps ? <OpsPage tab={tab} /> : <CreatorPage uid={session.uid} />}</main>
    </>
  );
}
