const KEEP_SYNC_PREFIX = 'keep-sync::';

export function parseNoteCategory(rawCategory: string | null | undefined) {
  const value = rawCategory || '';

  if (!value.startsWith(KEEP_SYNC_PREFIX)) {
    return {
      displayCategory: value || 'General',
      keepNoteName: null as string | null,
      isKeepSynced: false,
    };
  }

  const [, encodedName = '', ...displayParts] = value.split('::');
  const displayCategory = displayParts.join('::') || 'Google Keep';

  return {
    displayCategory,
    keepNoteName: encodedName ? decodeURIComponent(encodedName) : null,
    isKeepSynced: true,
  };
}

export function encodeKeepCategory(displayCategory: string | null | undefined, keepNoteName: string) {
  const safeDisplayCategory = (displayCategory || '').trim() || 'Google Keep';
  return `${KEEP_SYNC_PREFIX}${encodeURIComponent(keepNoteName)}::${safeDisplayCategory}`;
}

export function preserveKeepCategory(existingCategory: string | null | undefined, nextDisplayCategory: string | null | undefined) {
  const parsed = parseNoteCategory(existingCategory);
  if (!parsed.keepNoteName) {
    return (nextDisplayCategory || '').trim() || 'General';
  }

  return encodeKeepCategory(nextDisplayCategory || parsed.displayCategory, parsed.keepNoteName);
}

