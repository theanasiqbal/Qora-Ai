"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase-browser";
import { User, Session, SupabaseClient } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";

type SupabaseContextType = {
    supabase: SupabaseClient;
    user: User | null;
    session: Session | null;
    isLoading: boolean;
    isSignedIn: boolean;
    signOut: () => Promise<void>;
};

const SupabaseContext = createContext<SupabaseContextType | undefined>(undefined);

export function SupabaseProvider({ children }: { children: React.ReactNode }) {
    const [supabase] = useState(() => createBrowserSupabaseClient());
    const [user, setUser] = useState<User | null>(null);
    const [session, setSession] = useState<Session | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        // Get initial session
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
            setUser(session?.user ?? null);
            setIsLoading(false);
        });

        // Listen for auth changes
        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
            setSession(session);
            setUser(session?.user ?? null);
            setIsLoading(false);
            router.refresh();
        });

        return () => {
            subscription.unsubscribe();
        };
    }, [supabase, router]);

    const signOut = async () => {
        await supabase.auth.signOut();
        router.push("/");
        router.refresh();
    };

    return (
        <SupabaseContext.Provider
            value={{
                supabase,
                user,
                session,
                isLoading,
                isSignedIn: !!user,
                signOut,
            }}
        >
            {children}
        </SupabaseContext.Provider>
    );
}

export function useSupabaseUser() {
    const context = useContext(SupabaseContext);
    if (context === undefined) {
        throw new Error("useSupabaseUser must be used within a SupabaseProvider");
    }
    return context;
}
