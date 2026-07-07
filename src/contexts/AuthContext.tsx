import * as React from "react";
import type { Session, User } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";
import type { Role } from "@/lib/permissions";

export interface Profile {
  id: string;
  companyId: string;
  role: Role;
  fullName: string;
  email: string;
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  redeemInvite: (params: {
    inviteCode: string;
    fullName: string;
    email: string;
    password: string;
  }) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined);

async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (error || !data) return null;
  return {
    id: data.id,
    companyId: data.company_id,
    role: data.role,
    fullName: data.full_name,
    email: data.email,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<Session | null>(null);
  const [user, setUser] = React.useState<User | null>(null);
  const [profile, setProfile] = React.useState<Profile | null>(null);
  const [loading, setLoading] = React.useState(true);

  const loadProfile = React.useCallback(async (currentUser: User | null) => {
    if (!currentUser) {
      setProfile(null);
      return;
    }
    const p = await fetchProfile(currentUser.id);
    setProfile(p);
  }, []);

  React.useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      await loadProfile(data.session?.user ?? null);
      if (mounted) setLoading(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setUser(newSession?.user ?? null);
      void loadProfile(newSession?.user ?? null);
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signIn = React.useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }, []);

  const redeemInvite = React.useCallback(
    async (params: { inviteCode: string; fullName: string; email: string; password: string }) => {
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: params.email,
        password: params.password,
      });
      if (signUpError) throw signUpError;
      if (!signUpData.session) {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: params.email,
          password: params.password,
        });
        if (signInError) throw signInError;
      }

      const { error: rpcError } = await supabase.rpc("redeem_invite_code", {
        p_invite_code: params.inviteCode,
        p_full_name: params.fullName,
      });
      if (rpcError) throw rpcError;

      const { data: userData } = await supabase.auth.getUser();
      await loadProfile(userData.user ?? null);
    },
    [loadProfile]
  );

  const signOut = React.useCallback(async () => {
    await supabase.auth.signOut();
    setProfile(null);
  }, []);

  const refreshProfile = React.useCallback(async () => {
    await loadProfile(user);
  }, [loadProfile, user]);

  const value = React.useMemo(
    () => ({ session, user, profile, loading, signIn, redeemInvite, signOut, refreshProfile }),
    [session, user, profile, loading, signIn, redeemInvite, signOut, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
