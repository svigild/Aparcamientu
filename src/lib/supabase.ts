import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

const useMock = !supabaseUrl || !supabaseAnonKey;

export const supabase = useMock
  ? null
  : createClient(supabaseUrl, supabaseAnonKey);

export const IS_MOCK_MODE = useMock;
