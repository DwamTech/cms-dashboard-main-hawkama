"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  requestActivitySchema,
  type RequestActivity,
  type RequestCategory,
} from "./request-activity.contracts";
type State = {
  data?: RequestActivity;
  loading: boolean;
  error: boolean;
  retry: () => void;
};
const Context = createContext<State>({
  loading: false,
  error: false,
  retry: () => {},
});
export const useRequestActivity = () => useContext(Context);
export function notifyRequestActivityChanged() {
  if (typeof window !== "undefined")
    window.dispatchEvent(new Event("request-activity-changed"));
}
const cacheKey = (key: string) => `request-activity:${key}`;
/** Last good numbers, so the sidebar and timeline render instantly on navigation/reload. */
function readCachedActivity(key: string): RequestActivity | undefined {
  if (!key || typeof window === "undefined") return undefined;
  try {
    const raw = window.sessionStorage.getItem(cacheKey(key));
    if (!raw) return undefined;
    const parsed = requestActivitySchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}
function writeCachedActivity(key: string, data: RequestActivity) {
  try {
    window.sessionStorage.setItem(cacheKey(key), JSON.stringify(data));
  } catch {
    /* storage unavailable: numbers still come from the live request */
  }
}
/** Silent background refresh interval for the live counters and timeline. */
const LIVE_REFRESH_MS = 60_000;

export function RequestActivityProvider({
  categories,
  children,
}: {
  categories: RequestCategory[];
  children: ReactNode;
}) {
  const key = categories.join(",");
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<Omit<State, "retry"> & { key?: string }>({
    loading: Boolean(key),
    error: false,
  });
  const requestKey = `${key}:${attempt}`;
  // Previous successful payload stays visible while a refresh is in flight.
  const [lastData, setLastData] = useState<{
    key: string;
    data: RequestActivity;
  }>();
  useEffect(() => {
    if (!key) return;
    let active = true;
    // Deferred so the first paint matches the server, then cached numbers appear at once.
    void Promise.resolve().then(() => {
      const cached = readCachedActivity(key);
      if (active && cached)
        setLastData((current) =>
          current?.key === key ? current : { key, data: cached },
        );
    });
    return () => {
      active = false;
    };
  }, [key]);
  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    // Invalidate old numbers immediately, including while an action is refreshing.
    void fetch(`/api/request-activity?categories=${key}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        return requestActivitySchema.parse(await response.json());
      })
      .then((data) => {
        if (!controller.signal.aborted) {
          setLastData({ key, data });
          writeCachedActivity(key, data);
          setState({ key: requestKey, data, loading: false, error: false });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setState({ key: requestKey, loading: false, error: true });
      });
    return () => controller.abort();
  }, [key, requestKey]);
  useEffect(() => {
    if (!key) return;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      clearTimeout(timer);
      setState({ loading: true, error: false });
      timer = setTimeout(() => setAttempt((value) => value + 1), 150);
    };
    window.addEventListener("request-activity-changed", refresh);
    window.addEventListener("focus", refresh);
    const live = setInterval(() => {
      if (document.visibilityState === "visible")
        setAttempt((value) => value + 1);
    }, LIVE_REFRESH_MS);
    return () => {
      clearTimeout(timer);
      clearInterval(live);
      window.removeEventListener("request-activity-changed", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [key]);
  return (
    <Context.Provider
      value={{
        ...(state.key === requestKey
          ? state
          : { loading: Boolean(key), error: false }),
        // Never blank the numbers during a refresh: fall back to the last good payload.
        ...(state.key === requestKey && state.data
          ? {}
          : lastData?.key === key
            ? { data: lastData.data }
            : {}),
        retry: () => setAttempt((value) => value + 1),
      }}
    >
      {children}
    </Context.Provider>
  );
}
