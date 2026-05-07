// Supabase client — replaced with Django-compatible shim.
// auth.getUser() / auth.getSession() returns the locally stored Django user.
// supabase.from() calls are no-ops that return empty data to avoid errors.
import type { Database } from './types';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

function getDjangoUser() {
  try {
    const raw = localStorage.getItem('auth_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getDjangoToken() {
  return localStorage.getItem('auth_token') || null;
}

// Build a mock supabase that returns Django user info for auth calls
// and silently returns empty arrays for DB queries so pages don't crash.
const mockSubscription = { unsubscribe: () => {} };

const djangoAuth = {
  onAuthStateChange: (_cb: any) => ({ data: { subscription: mockSubscription } }),
  getSession: async () => {
    const user = getDjangoUser();
    const token = getDjangoToken();
    if (!user || !token) return { data: { session: null } };
    return { data: { session: { user, access_token: token } } };
  },
  getUser: async () => {
    const user = getDjangoUser();
    return { data: { user }, error: null };
  },
  signInWithPassword: async () => ({ error: new Error('Use Django login') }),
  signUp: async () => ({ error: new Error('Use Django signup') }),
  signOut: async () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    return { error: null };
  },
  updateUser: async (_data: any) => ({ error: null }),
  resend: async () => ({ error: null }),
  resetPasswordForEmail: async () => ({ error: null }),
  signInWithOtp: async () => ({ error: null }),
  verifyOtp: async () => ({ error: null }),
};

function makeQueryBuilder() {
  const builder: any = {
    select: () => builder,
    insert: () => builder,
    update: () => builder,
    delete: () => builder,
    upsert: () => builder,
    eq: () => builder,
    neq: () => builder,
    in: () => builder,
    is: () => builder,
    gt: () => builder,
    lt: () => builder,
    gte: () => builder,
    lte: () => builder,
    like: () => builder,
    ilike: () => builder,
    or: () => builder,
    filter: () => builder,
    order: () => builder,
    limit: () => builder,
    range: () => builder,
    single: async () => ({ data: null, error: null }),
    maybeSingle: async () => ({ data: null, error: null }),
    then: (resolve: any) => resolve({ data: [], error: null, count: 0 }),
  };
  return builder;
}

function makeChannelBuilder() {
  const ch: any = {
    on: () => ch,
    subscribe: () => ch,
  };
  return ch;
}

const djangoMock: any = {
  auth: djangoAuth,
  from: (_table: string) => makeQueryBuilder(),
  channel: (_name: string) => makeChannelBuilder(),
  removeChannel: () => {},
  storage: {
    from: (_bucket: string) => ({
      upload: async () => ({ error: null }),
      getPublicUrl: () => ({ data: { publicUrl: '' } }),
      remove: async () => ({ error: null }),
    }),
  },
};

// If real Supabase env vars are present, create the client but override
// auth and from() so all DB calls are intercepted (data comes from Django API).
let _supabase: any;
if (SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY) {
  const realClient = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { storage: localStorage, persistSession: false, autoRefreshToken: false }
  });
  // Patch auth methods to use Django
  realClient.auth.getUser = djangoAuth.getUser as any;
  realClient.auth.getSession = djangoAuth.getSession as any;
  realClient.auth.onAuthStateChange = djangoAuth.onAuthStateChange as any;
  realClient.auth.signOut = djangoAuth.signOut as any;
  realClient.auth.updateUser = djangoAuth.updateUser as any;
  // Intercept all from() calls so no real Supabase DB requests are made
  (realClient as any).from = (_table: string) => makeQueryBuilder();
  (realClient as any).channel = (_name: string) => makeChannelBuilder();
  (realClient as any).removeChannel = () => {};
  _supabase = realClient;
} else {
  _supabase = djangoMock;
}

export const supabase = _supabase as ReturnType<typeof createClient<Database>>;