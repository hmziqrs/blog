import type { Analytics } from "@firebase/analytics";
import { onConsent } from "@hmziqrs/brand-core/consent";

const firebaseConfig = {
  apiKey: import.meta.env.PUBLIC_FIREBASE_API_KEY,
  authDomain: import.meta.env.PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.PUBLIC_FIREBASE_APP_ID,
  measurementId: import.meta.env.PUBLIC_FIREBASE_MEASUREMENT_ID,
};

export let analytics: Analytics | undefined;
let logEventFn: typeof import("@firebase/analytics").logEvent | undefined;
let initPromise: Promise<void> | undefined;

export async function initAnalytics(): Promise<void> {
  if (typeof window === "undefined" || analytics) return;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const [{ initializeApp }, { getAnalytics, logEvent }] = await Promise.all([
      import("@firebase/app"),
      import("@firebase/analytics"),
    ]);
    const app = initializeApp(firebaseConfig);
    analytics = getAnalytics(app);
    logEventFn = logEvent;
  })().catch(() => {
    initPromise = undefined;
  });

  await initPromise;
}

export function logAnalyticsEvent(name: string, params?: Record<string, unknown>) {
  if (analytics && logEventFn) {
    logEventFn(analytics, name, params);
    return;
  }
  if (initPromise) {
    void initPromise.then(() => {
      if (analytics && logEventFn) logEventFn(analytics, name, params);
    });
  }
}

// Analytics starts only once the visitor allows it in the consent banner
// (now, if they already did, or the moment they choose).
if (typeof window !== "undefined") onConsent("analytics", () => void initAnalytics());
