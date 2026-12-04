export function isSafeInternalPath(value: string | null | undefined): value is string {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//');
}

export function getReturnToPath(value: string | null | undefined, fallback: string) {
  return isSafeInternalPath(value) ? value : fallback;
}

export function withReturnTo(href: string, returnTo: string | null | undefined) {
  if (!isSafeInternalPath(returnTo)) {
    return href;
  }

  const url = new URL(href, 'http://localhost');
  url.searchParams.set('returnTo', returnTo);
  return `${url.pathname}${url.search}`;
}
