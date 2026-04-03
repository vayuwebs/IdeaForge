export type ContextFinanceEntry = {
  description?: string | null;
  amount?: number | null;
  expense_date?: string | null;
};

export type ContextSnapshot = {
  staff?: Array<{ full_name?: string | null; role?: string | null; department?: string | null; email?: string | null }>;
  tasks?: Array<{ title?: string | null; status?: string | null; priority?: string | null }>;
  notes?: Array<{ title?: string | null; category?: string | null }>;
  ideas?: Array<{ title?: string | null; overall_score?: number | null; summary?: string | null }>;
  finance?: {
    balance?: number;
    income?: number;
    expenses?: number;
    currency?: string;
    recentEntries?: ContextFinanceEntry[];
  };
  calendar?: { connected?: boolean; upcoming?: Array<{ summary?: string | null; startsAt?: string | null }> };
};

export type ContextFile = {
  id: string;
  scope: 'module' | 'member';
  title: string;
  tags: string[];
  body: string;
};

function tokenize(text: string) {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 1);
}

function uniq(values: string[]) {
  return Array.from(new Set(values));
}

export function buildContextFiles(snapshot?: ContextSnapshot): ContextFile[] {
  if (!snapshot) return [];

  const files: ContextFile[] = [];
  const finance = snapshot.finance;
  const financeEntries = finance?.recentEntries || [];

  files.push({
    id: 'tab-dashboard',
    scope: 'module',
    title: 'Dashboard Context',
    tags: ['dashboard', 'overview', 'summary', 'workspace'],
    body: [
      'Workspace overview for IdeaForge.',
      `Staff members loaded: ${(snapshot.staff || []).length}.`,
      `Tasks loaded: ${(snapshot.tasks || []).length}.`,
      `Notes loaded: ${(snapshot.notes || []).length}.`,
      `Ideas loaded: ${(snapshot.ideas || []).length}.`,
      `Calendar connected: ${snapshot.calendar?.connected ? 'yes' : 'no'}.`,
      finance ? `Current balance: ${finance.balance ?? 0} ${finance.currency || 'INR'}.` : 'No finance summary available.',
    ].join('\n'),
  });

  files.push({
    id: 'tab-finance',
    scope: 'module',
    title: 'Finance Tab Context',
    tags: ['finance', 'budget', 'expenses', 'income', 'revenue', 'balance', 'transaction'],
    body: [
      `Current balance: ${finance?.balance ?? 0} ${finance?.currency || 'INR'}.`,
      `Recorded income: ${finance?.income ?? 0} ${finance?.currency || 'INR'}.`,
      `Recorded expenses: ${finance?.expenses ?? 0} ${finance?.currency || 'INR'}.`,
      `Recent entries: ${
        financeEntries.length > 0
          ? financeEntries
              .slice(0, 5)
              .map((entry) => `${entry.expense_date || 'unknown date'} - ${entry.description || 'Untitled entry'} (${entry.amount ?? 0})`)
              .join('; ')
          : 'none'
      }.`,
    ].join('\n'),
  });

  files.push({
    id: 'tab-tasks',
    scope: 'module',
    title: 'Tasks Tab Context',
    tags: ['tasks', 'task', 'todo', 'in progress', 'review', 'done', 'deadline', 'priority'],
    body: [
      `Recent tasks: ${
        (snapshot.tasks || [])
          .slice(0, 8)
          .map((task) => `${task.title || 'Untitled'} [${task.status || 'todo'}${task.priority ? `, ${task.priority}` : ''}]`)
          .join('; ') || 'none'
      }.`,
    ].join('\n'),
  });

  files.push({
    id: 'tab-notes',
    scope: 'module',
    title: 'Notes Tab Context',
    tags: ['notes', 'note', 'document', 'docs', 'memo', 'knowledge'],
    body: [
      `Recent notes: ${
        (snapshot.notes || [])
          .slice(0, 8)
          .map((note) => `${note.title || 'Untitled'} (${note.category || 'General'})`)
          .join('; ') || 'none'
      }.`,
    ].join('\n'),
  });

  files.push({
    id: 'tab-calendar',
    scope: 'module',
    title: 'Calendar Tab Context',
    tags: ['calendar', 'meeting', 'schedule', 'event', 'availability'],
    body: [
      `Calendar connected: ${snapshot.calendar?.connected ? 'yes' : 'no'}.`,
      `Upcoming items: ${
        (snapshot.calendar?.upcoming || [])
          .slice(0, 8)
          .map((event) => `${event.summary || 'Untitled'} at ${event.startsAt || 'unknown time'}`)
          .join('; ') || 'none'
      }.`,
    ].join('\n'),
  });

  files.push({
    id: 'tab-staff',
    scope: 'module',
    title: 'Staff Tab Context',
    tags: ['staff', 'team', 'member', 'employee', 'people', 'contact'],
    body: [
      `Team members: ${
        (snapshot.staff || [])
          .slice(0, 12)
          .map((member) => `${member.full_name || 'Unknown'} (${member.role || 'No role'}${member.department ? `, ${member.department}` : ''}${member.email ? `, ${member.email}` : ''})`)
          .join('; ') || 'none'
      }.`,
    ].join('\n'),
  });

  files.push({
    id: 'tab-ideas',
    scope: 'module',
    title: 'Ideas Tab Context',
    tags: ['ideas', 'idea', 'evaluation', 'score', 'business', 'startup'],
    body: [
      `Recent ideas: ${
        (snapshot.ideas || [])
          .slice(0, 8)
          .map((idea) => `${idea.title || 'Untitled'} (${idea.overall_score ?? 0}/100${idea.summary ? `, ${idea.summary}` : ''})`)
          .join('; ') || 'none'
      }.`,
    ].join('\n'),
  });

  (snapshot.staff || []).forEach((member, index) => {
    const name = member.full_name || `Member ${index + 1}`;
    const tags = uniq([
      'staff',
      'member',
      ...tokenize(name),
      ...tokenize(member.role || ''),
      ...tokenize(member.department || ''),
      ...tokenize(member.email || ''),
    ]);

    files.push({
      id: `member-${index}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      scope: 'member',
      title: `${name} Context`,
      tags,
      body: [
        `Name: ${name}.`,
        `Role: ${member.role || 'Not specified'}.`,
        `Department: ${member.department || 'Not specified'}.`,
        `Email: ${member.email || 'Not specified'}.`,
      ].join('\n'),
    });
  });

  return files;
}

export function selectRelevantContextFiles(command: string, files: ContextFile[], limit = 8) {
  const commandTokens = tokenize(command);
  const lowerCommand = command.toLowerCase();

  return [...files]
    .map((file) => {
      let score = 0;
      for (const tag of file.tags) {
        if (lowerCommand.includes(tag.toLowerCase())) {
          score += 3;
        }
        if (commandTokens.includes(tag.toLowerCase())) {
          score += 2;
        }
      }
      for (const token of commandTokens) {
        if (file.body.toLowerCase().includes(token)) {
          score += 1;
        }
      }
      if (file.scope === 'module' && score === 0 && ['budget', 'finance', 'task', 'note', 'meeting', 'staff', 'idea'].some((word) => lowerCommand.includes(word))) {
        if (file.tags.some((tag) => lowerCommand.includes(tag))) {
          score += 2;
        }
      }
      return { file, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.file);
}

export function renderContextFiles(files: ContextFile[]) {
  if (files.length === 0) {
    return 'No matching context files were selected.';
  }

  return files
    .map((file) => `## ${file.title}\n${file.body}`)
    .join('\n\n');
}
