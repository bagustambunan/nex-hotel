import { useEffect, useState } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth } from "./firebase";
import CreatorPage from "./CreatorPage";
import OpsPage from "./OpsPage";

// emulator users from data/seed.json, all share one password
const DEMO_USERS = [
  { label: "Creator A", email: "a@example.com" },
  { label: "Creator B", email: "b@example.com" },
  { label: "Ops", email: "ops@example.com" },
];

type Session = { uid: string; email: string; isOps: boolean };

export default function App() {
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

  if (session === undefined) return <p className="note">Loading...</p>;

  if (session === null) {
    return (
      <main>
        <h1>Submission review</h1>
        <p>Sign in as:</p>
        <div className="row">
          {DEMO_USERS.map((u) => (
            <button key={u.email} onClick={() => login(u.email)}>
              {u.label}
            </button>
          ))}
        </div>
        {loginError && <p className="error">Sign in failed. Are the emulators running and seeded?</p>}
      </main>
    );
  }

  return (
    <main>
      <header className="row">
        <h1>Submission review</h1>
        <span className="spacer" />
        <span>{session.email}</span>
        <button onClick={() => signOut(auth)}>Sign out</button>
      </header>
      {session.isOps ? <OpsPage /> : <CreatorPage uid={session.uid} />}
    </main>
  );
}
