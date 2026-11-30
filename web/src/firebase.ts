import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import { connectFunctionsEmulator, getFunctions } from "firebase/functions";

// emulators only: fake project id, no real config or secrets
const app = initializeApp({ projectId: "demo-nex", apiKey: "demo-key" });

export const auth = getAuth(app);
export const db = getFirestore(app);
export const functions = getFunctions(app);

connectAuthEmulator(auth, "http://localhost:9099", { disableWarnings: true });
connectFirestoreEmulator(db, "localhost", 8080);
connectFunctionsEmulator(functions, "localhost", 5001);
