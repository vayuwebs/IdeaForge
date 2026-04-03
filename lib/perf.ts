export function startTimer(label: string, meta?: Record<string, unknown>) {
  const startedAt = Date.now();

  return {
    end(extra?: Record<string, unknown>) {
      const durationMs = Date.now() - startedAt;
      console.info(
        `[perf] ${label} ${durationMs}ms`,
        meta || extra ? { ...meta, ...extra } : undefined
      );
      return durationMs;
    },
  };
}
