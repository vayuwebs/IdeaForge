type SupabaseLikeError = {
  code?: string | null;
  message?: string | null;
};

function getErrorMessage(error: SupabaseLikeError | null | undefined) {
  return (error?.message || '').toLowerCase();
}

export function isMissingColumnError(
  error: SupabaseLikeError | null | undefined,
  columnName?: string
) {
  if (error?.code !== 'PGRST204') return false;
  if (!columnName) return true;
  return getErrorMessage(error).includes(`'${columnName.toLowerCase()}'`);
}

export function isMissingRelationError(
  error: SupabaseLikeError | null | undefined,
  relationName?: string
) {
  const message = getErrorMessage(error);
  const matchesCode = error?.code === 'PGRST205' || message.includes('could not find the table');
  if (!matchesCode) return false;
  if (!relationName) return true;
  return message.includes(`'${relationName.toLowerCase()}'`);
}

export async function safeSelectList<T>(
  queryPromise: PromiseLike<{ data: T[] | null; error: SupabaseLikeError | null }>
) {
  const { data, error } = await queryPromise;
  if (error && !isMissingRelationError(error)) {
    throw new Error(error.message || 'Failed to load records.');
  }
  return data || [];
}
