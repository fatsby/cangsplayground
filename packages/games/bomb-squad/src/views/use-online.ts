import { useEffect, useState } from "react";

/**
 * Browser connectivity as reported by the `online`/`offline` events. It cannot tell a slow link
 * or a dropped game socket from a healthy one; those need a connection state from the app shell.
 */
export function useOnline(): boolean {
  const [online, setOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return online;
}
