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
  const normalizedRelationName = relationName.toLowerCase();
  return (
    message.includes(`'${normalizedRelationName}'`) ||
    message.includes(`'public.${normalizedRelationName}'`) ||
    message.includes(`"${normalizedRelationName}"`) ||
    message.includes(`"public.${normalizedRelationName}"`) ||
    message.includes(`.${normalizedRelationName}`)
  );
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

const TASK_WRITE_FALLBACK_COLUMNS = ['assigned_team_id', 'assignment_type', 'assigned_to'] as const;

export async function insertTaskWithSchemaFallback<T>(
  admin: any,
  payload: Record<string, any>
): Promise<{ data: T | null; error: SupabaseLikeError | null }> {
  const currentPayload = { ...payload };
  let attempts = 0;

  while (attempts < TASK_WRITE_FALLBACK_COLUMNS.length + 1) {
    const result = await admin.from('tasks').insert(currentPayload).select('*').single();
    if (!result.error) {
      return result;
    }

    const missingColumn = TASK_WRITE_FALLBACK_COLUMNS.find((column) =>
      isMissingColumnError(result.error, column)
    );

    if (!missingColumn) {
      return result;
    }

    delete currentPayload[missingColumn];
    attempts += 1;
  }

  return { data: null, error: { message: 'Failed to insert task.' } };
}

export async function updateTaskWithSchemaFallback<T>(
  admin: any,
  taskId: string,
  workspaceId: string,
  updates: Record<string, any>
): Promise<{ data: T | null; error: SupabaseLikeError | null }> {
  const currentUpdates = { ...updates };
  let attempts = 0;

  while (attempts < TASK_WRITE_FALLBACK_COLUMNS.length + 1) {
    const result = await admin
      .from('tasks')
      .update(currentUpdates)
      .eq('workspace_id', workspaceId)
      .eq('id', taskId)
      .select('*')
      .single();

    if (!result.error) {
      return result;
    }

    const missingColumn = TASK_WRITE_FALLBACK_COLUMNS.find((column) =>
      isMissingColumnError(result.error, column)
    );

    if (!missingColumn) {
      return result;
    }

    delete currentUpdates[missingColumn];
    attempts += 1;
  }

  return { data: null, error: { message: 'Failed to update task.' } };
}
