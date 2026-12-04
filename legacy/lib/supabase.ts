import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// Provide fallback mock client if env variables are missing
export const supabase = supabaseUrl && supabaseKey 
  ? createClient(supabaseUrl, supabaseKey)
  : {
      from: (table: string) => ({
        insert: (data: any) => {
          console.log(`[MOCK SUPABASE] Inserting into ${table}`);
          return {
            select: () => ({
              single: async () => {
                return { data: { id: '123', ...data }, error: null };
              }
            })
          };
        },
        select: () => ({
          eq: () => ({
            single: async () => {
              console.log(`[MOCK SUPABASE] Select single from ${table}`);
              return { data: { id: 'mock-id-123' }, error: null };
            }
          })
        })
      })
    } as any;
