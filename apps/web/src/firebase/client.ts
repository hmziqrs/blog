import { initializeApp } from "@firebase/app";
import { getAnalytics } from "@firebase/analytics";
import { onConsent } from "@hmziq/brand-core/consent";

const firebaseConfig = {
  apiKey: import.meta.env.PUBLIC_FIREBASE_API_KEY,
  authDomain: import.meta.env.PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.PUBLIC_FIREBASE_APP_ID,
  measurementId: import.meta.env.PUBLIC_FIREBASE_MEASUREMENT_ID,
};

const app = initializeApp(firebaseConfig);

export let analytics: ReturnType<typeof getAnalytics> | undefined;

export function initAnalytics() {
  if (typeof window === "undefined" || analytics) return;
  analytics = getAnalytics(app);
}

// Analytics starts only once the visitor allows it in the consent banner
// (now, if they already did, or the moment they choose).
if (typeof window !== "undefined") onConsent("analytics", initAnalytics);
