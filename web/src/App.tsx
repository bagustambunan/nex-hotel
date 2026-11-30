import { useEffect, useState } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth } from "./firebase";
import CreatorPage from "./CreatorPage";
import OpsPage from "./OpsPage";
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
      <main>
        <header className="row">
          <h1>{t("app.title")}</h1>
          <span className="spacer" />
          {toggleLang}
        </header>
        <p>{t("app.signInAs")}</p>
        <div className="row">
          {DEMO_USERS.map((u) => (
            <button key={u.email} onClick={() => login(u.email)}>
              {t(u.label)}
            </button>
          ))}
        </div>
        {loginError && <p className="error">{t("app.loginFailed")}</p>}
      </main>
    );
  }

  return (
    <main>
      <header className="row">
        <h1>{t("app.title")}</h1>
        <span className="spacer" />
        <span>{session.email}</span>
        {toggleLang}
        <button onClick={() => signOut(auth)}>{t("app.signOut")}</button>
      </header>
      {session.isOps ? <OpsPage /> : <CreatorPage uid={session.uid} />}
    </main>
  );
}
