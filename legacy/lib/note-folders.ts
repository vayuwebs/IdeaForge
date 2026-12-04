export function normalizeNoteFolder(value?: string | null) {
  const trimmed = value?.trim();
  return trimmed || 'General';
}

export function resolveNoteFolder(options: {
  folder?: string | null;
  category?: string | null;
  existingFolder?: string | null;
  newFolder?: string | null;
}) {
  return normalizeNoteFolder(
    options.newFolder ||
      options.folder ||
      options.category ||
      options.existingFolder
  );
}

export function getUniqueNoteFolders(
  values: Array<string | null | undefined>
) {
  return Array.from(new Set(values.map((value) => normalizeNoteFolder(value)))).sort(
    (a, b) => a.localeCompare(b)
  );
}
