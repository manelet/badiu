import { createContext, type PropsWithChildren, use, useEffect, useState } from "react";

import { loadSession, pb } from "@/lib/pocketbase";
import { queryClient } from "@/lib/queryClient";

export type User = { id: string; email: string; name: string };
export type Session = { status: "loading" | "signedOut" | "signedIn"; user: User | null };

const SessionContext = createContext<Session>({ status: "loading", user: null });

export function useSession() {
  return use(SessionContext);
}

function currentSession(): Session {
  const { isValid, record } = pb.authStore;
  if (!isValid || !record) return { status: "signedOut", user: null };
  return { status: "signedIn", user: { id: record.id, email: record.email, name: record.name } };
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session>({ status: "loading", user: null });

  useEffect(() => {
    const stop = pb.authStore.onChange(() => {
      const next = currentSession();
      // The next user on this phone must not see the data of this one.
      if (next.status === "signedOut") queryClient.clear();
      setSession(next);
    });

    loadSession().then(() => {
      // Extends the session. After a 401, the store is already clear. Without a connection, the session stays.
      if (pb.authStore.isValid) pb.collection("users").authRefresh().catch(() => {});
    });
    return stop;
  }, []);

  return <SessionContext value={session}>{children}</SessionContext>;
}
