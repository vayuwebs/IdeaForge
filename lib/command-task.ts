type ParsedCommandTask = {
  originalCommand?: string | null;
  data?: {
    title?: string | null;
    description?: string | null;
    priority?: string | null;
    dueDate?: string | null;
    status?: string | null;
    operation?: string | null;
    selectedTaskId?: string | null;
    similarTasks?: Array<{ id?: string | null; title?: string | null }>;
  };
};

function normalizeWhitespace(value: string) {
  return value.replace(/\s+/g, ' ').trim();
}

function extractQuotedTaskText(value?: string | null) {
  if (!value) return '';
  const match = value.match(/["“](.+?)["”]/);
  return normalizeWhitespace(match?.[1] || '');
}

function stripTaskCommandPhrases(value: string) {
  return normalizeWhitespace(
    value
      .replace(/^(please\s+)?(create|add|make|set up|set|schedule|track|remind)\s+/i, '')
      .replace(/^(me\s+)?(a\s+)?(new\s+)?(task|todo|to-do|reminder)\s+/i, '')
      .replace(/^(for|by|due)\s+(today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday|next week|this week)\b[:,]?\s*/i, '')
      .replace(/\b(for|by|due)\s+(today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday|next week|this week)\b[:,]?\s*/gi, ' ')
      .replace(/\bthat is about\b\s*:?\s*/i, '')
      .replace(/\babout\b\s*:?\s*/i, '')
      .replace(/^to\s+/i, '')
      .replace(/^[\s:;,-]+|[\s:;,-]+$/g, '')
  );
}

export function getCommandTaskTitle(parsed: ParsedCommandTask) {
  const quoted =
    extractQuotedTaskText(parsed.data?.title) || extractQuotedTaskText(parsed.originalCommand);

  const cleaned = stripTaskCommandPhrases(
    quoted || parsed.data?.title || parsed.originalCommand || 'Untitled Task'
  );

  return cleaned || 'Untitled Task';
}

export function getCommandTaskDescription(parsed: ParsedCommandTask, title?: string) {
  const candidate = normalizeWhitespace(parsed.data?.description || '');
  if (!candidate) return '';

  const normalizedTitle = normalizeWhitespace(title || '');
  const normalizedCommand = normalizeWhitespace(parsed.originalCommand || '');
  const cleanedCandidate = stripTaskCommandPhrases(candidate);

  if (
    candidate.toLowerCase() === normalizedCommand.toLowerCase() ||
    candidate.toLowerCase() === normalizedTitle.toLowerCase() ||
    cleanedCandidate.toLowerCase() === normalizedTitle.toLowerCase()
  ) {
    return '';
  }

  return candidate;
}
