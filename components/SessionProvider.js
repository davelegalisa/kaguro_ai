"use client";
// Keeps track of the logged-in teacher and their profile.
// Any page inside /dashboard can call useSession() to read them.
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabaseClient";

const SessionContext = createContext(null);

export function useSession() {
  return useContext(SessionContext);
}

export default function SessionProvider({ children }) {
  const router = useRouter();
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (userId) => {
    const { data } = await getSupabase().from("profiles").select("*").eq("id", userId).single();
    setProfile(data);
  }, []);

  useEffect(() => {
    const supabase = getSupabase();

    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.replace("/login");
        return;
      }
      setSession(data.session);
      loadProfile(data.session.user.id).finally(() => setLoading(false));
    });

    // React to logouts and token refreshes.
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!newSession) router.replace("/login");
      setSession(newSession);
    });
    return () => listener.subscription.unsubscribe();
  }, [router, loadProfile]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-tinta/60">
        Loading your workspace…
      </div>
    );
  }

  const value = {
    session,
    user: session?.user,
    profile,
    refreshProfile: () => loadProfile(session.user.id),
  };

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
