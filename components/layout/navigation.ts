import type { AppRole } from '@/lib/access';

export type NavigationItem = {
  href: string;
  label: string;
  icon: string;
};

export function getSidebarLinks(role: AppRole): NavigationItem[] {
  const common: NavigationItem[] = [
    { href: '/dashboard', label: 'Dashboard', icon: 'home' },
    { href: '/management/teams', label: 'Teams', icon: 'building2' },
    { href: '/management/tasks', label: 'Tasks', icon: 'checkSquare' },
    { href: '/management/calendar', label: 'Calendar', icon: 'calendar' },
    { href: '/management/notes', label: 'Notes', icon: 'fileText' },
    { href: '/evaluate', label: 'Evaluate Idea', icon: 'lightbulb' },
    { href: '/ideas', label: 'Ideas', icon: 'sparkles' },
  ];

  if (role === 'owner' || role === 'admin') {
    return [
      ...common,
      { href: '/management/staff', label: 'People', icon: 'users' },
      { href: '/management/finance', label: 'Finance', icon: 'banknote' },
      { href: '/management/email', label: 'Email', icon: 'mail' },
      { href: '/management', label: 'Command Centre', icon: 'settings' },
      { href: '/admin', label: 'Admin Panel', icon: 'shield' },
    ];
  }

  if (role === 'manager') {
    return [
      ...common,
      { href: '/management/staff', label: 'Team People', icon: 'users' },
      { href: '/management/email', label: 'Email', icon: 'mail' },
      { href: '/management', label: 'Command Centre', icon: 'settings' },
    ];
  }

  if (role === 'member') {
    return [
      { href: '/dashboard', label: 'My Dashboard', icon: 'home' },
      { href: '/management/teams', label: 'My Team', icon: 'building2' },
      { href: '/management/tasks', label: 'My Tasks', icon: 'checkSquare' },
      { href: '/management/calendar', label: 'Calendar', icon: 'calendar' },
      { href: '/management/notes', label: 'Notes', icon: 'fileText' },
      { href: '/ideas', label: 'Ideas', icon: 'sparkles' },
    ];
  }

  return [
    { href: '/dashboard', label: 'Overview', icon: 'home' },
    { href: '/management/teams', label: 'Teams', icon: 'building2' },
    { href: '/management/notes', label: 'Notes', icon: 'fileText' },
    { href: '/ideas', label: 'Ideas', icon: 'sparkles' },
  ];
}

export function getMobileLinks(role: AppRole): NavigationItem[] {
  if (role === 'owner' || role === 'admin') {
    return [
      { href: '/dashboard', label: 'Home', icon: 'home' },
      { href: '/management/teams', label: 'Teams', icon: 'building2' },
      { href: '/management/tasks', label: 'Tasks', icon: 'checkSquare' },
      { href: '/management/calendar', label: 'Events', icon: 'calendar' },
      { href: '/management', label: 'Manage', icon: 'settings' },
    ];
  }

  if (role === 'manager') {
    return [
      { href: '/dashboard', label: 'Home', icon: 'home' },
      { href: '/management/teams', label: 'Team', icon: 'building2' },
      { href: '/management/tasks', label: 'Tasks', icon: 'checkSquare' },
      { href: '/management/calendar', label: 'Events', icon: 'calendar' },
      { href: '/management', label: 'Manage', icon: 'settings' },
    ];
  }

  if (role === 'member') {
    return [
      { href: '/dashboard', label: 'Home', icon: 'home' },
      { href: '/management/teams', label: 'Team', icon: 'building2' },
      { href: '/management/tasks', label: 'Tasks', icon: 'checkSquare' },
      { href: '/management/notes', label: 'Notes', icon: 'fileText' },
      { href: '/management/calendar', label: 'Events', icon: 'calendar' },
    ];
  }

  return [
    { href: '/dashboard', label: 'Home', icon: 'home' },
    { href: '/management/teams', label: 'Teams', icon: 'building2' },
    { href: '/ideas', label: 'Ideas', icon: 'sparkles' },
    { href: '/management/notes', label: 'Notes', icon: 'fileText' },
  ];
}
