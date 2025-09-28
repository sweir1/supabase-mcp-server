import { createClient } from '@supabase/supabase-js';
import { config } from './config.js';

export const supabase = createClient(
  config.supabaseUrl,
  config.supabaseServiceKey,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  }
);

export function validateTableName(table: string): boolean {
  const tableNameRegex = /^[a-zA-Z_][a-zA-Z0-9_]*$/;
  return tableNameRegex.test(table);
}

export function validateColumnName(column: string): boolean {
  const columnNameRegex = /^[a-zA-Z_][a-zA-Z0-9_]*$/;
  return columnNameRegex.test(column);
}

export function sanitizeValue(value: unknown): unknown {
  if (typeof value === 'string') {
    return value.replace(/['";\\]/g, '');
  }
  return value;
}