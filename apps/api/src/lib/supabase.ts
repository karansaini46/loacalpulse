import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env';

// We use the service role key for the backend to bypass RLS when necessary
// or perform administrative actions. Be careful with this client.
export const supabaseAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

// Regular client for user-context operations
export const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});
