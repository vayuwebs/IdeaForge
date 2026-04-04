type SubmissionEntry = {
  timestamps: number[];
  fingerprints: Map<string, number[]>;
};

type SubmissionStore = Map<string, SubmissionEntry>;

declare global {
  // eslint-disable-next-line no-var
  var __ideaforgeSubmissionGuard: SubmissionStore | undefined;
}

function getStore() {
  if (!globalThis.__ideaforgeSubmissionGuard) {
    globalThis.__ideaforgeSubmissionGuard = new Map();
  }

  return globalThis.__ideaforgeSubmissionGuard;
}

function normalizeFingerprint(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 500);
}

export function guardSubmission(options: {
  actorId: string;
  scope: string;
  fingerprint: string;
  rateLimit?: { windowMs: number; max: number };
  duplicateLimit?: { windowMs: number; max: number };
}) {
  const rateLimit = options.rateLimit || { windowMs: 10 * 60 * 1000, max: 10 };
  const duplicateLimit = options.duplicateLimit || { windowMs: 24 * 60 * 60 * 1000, max: 2 };
  const store = getStore();
  const key = `${options.scope}:${options.actorId}`;
  const now = Date.now();
  const entry = store.get(key) || { timestamps: [], fingerprints: new Map<string, number[]>() };

  entry.timestamps = entry.timestamps.filter((timestamp) => now - timestamp < rateLimit.windowMs);
  if (entry.timestamps.length >= rateLimit.max) {
    return {
      ok: false as const,
      error: 'Too many requests. Please wait a moment before trying again.',
      code: 'rate-limit',
    };
  }

  const normalizedFingerprint = normalizeFingerprint(options.fingerprint);
  const existingFingerprintTimestamps = (
    entry.fingerprints.get(normalizedFingerprint) || []
  ).filter((timestamp) => now - timestamp < duplicateLimit.windowMs);

  if (existingFingerprintTimestamps.length >= duplicateLimit.max) {
    return {
      ok: false as const,
      error: 'This looks too similar to something you already submitted. Please change it before trying again.',
      code: 'duplicate-limit',
    };
  }

  entry.timestamps.push(now);
  existingFingerprintTimestamps.push(now);
  entry.fingerprints.set(normalizedFingerprint, existingFingerprintTimestamps);
  store.set(key, entry);

  return { ok: true as const };
}
