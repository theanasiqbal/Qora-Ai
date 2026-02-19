import { createClient, SupabaseClient } from "@supabase/supabase-js";

// Browser/public client (uses anon key, respects RLS)
export const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// Server-side admin client (bypasses RLS, use only in API routes / server components)
// Lazy-initialized to avoid crashes when env vars aren't loaded yet
let _supabaseAdmin: SupabaseClient | null = null;

export const supabaseAdmin: SupabaseClient = new Proxy({} as SupabaseClient, {
    get(_target, prop) {
        if (!_supabaseAdmin) {
            const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
            const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
            if (!url || !key) {
                throw new Error(
                    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY"
                );
            }
            _supabaseAdmin = createClient(url, key);
        }
        return (_supabaseAdmin as any)[prop];
    },
});
