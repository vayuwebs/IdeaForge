export async function listNotifications({ supabase, userId, limit }: any) {
  return [];
}

export async function markAllNotificationsRead({ supabase, userId }: any) {
  return 0;
}

export async function markNotificationRead({ supabase, notificationId, userId }: any) {
  return true;
}

export function normalizeNotificationState(state: any) {
  return 'read';
}

export async function updateNotificationState({ supabase, id, userId, state }: any) {
  return { id, state };
}

