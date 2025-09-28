import { PostgrestError } from '@supabase/supabase-js';

export class SupabaseError extends Error {
  constructor(
    message: string,
    public readonly code?: string,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = 'SupabaseError';
  }
}

export function formatError(error: unknown): string {
  if (error instanceof SupabaseError) {
    return `${error.message}${error.code ? ` (Code: ${error.code})` : ''}`;
  }

  if (error && typeof error === 'object' && 'message' in error) {
    const err = error as PostgrestError;
    return `${err.message}${err.code ? ` (Code: ${err.code})` : ''}`;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}

export function isPostgrestError(error: unknown): error is PostgrestError {
  return (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    'code' in error
  );
}

export function handleDatabaseError(error: unknown): never {
  if (isPostgrestError(error)) {
    throw new SupabaseError(
      `Database operation failed: ${error.message}`,
      error.code,
      error
    );
  }
  throw new SupabaseError('Database operation failed', undefined, error);
}