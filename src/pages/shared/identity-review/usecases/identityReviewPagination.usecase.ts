export function nextIdentityReviewCursors(history: readonly (string | undefined)[], nextCursor: string | null) {
  if (!nextCursor || history.includes(nextCursor)) return history;
  return [...history, nextCursor];
}

export function previousIdentityReviewCursors(history: readonly (string | undefined)[]) {
  return history.length > 1 ? history.slice(0, -1) : history;
}

export function isIdentityReviewRequestCurrent(
  requestId: number,
  activeRequestId: number,
  signal: AbortSignal,
  requestScope: string,
  currentScope: string,
) {
  return Boolean(requestScope) && requestScope === currentScope && requestId === activeRequestId && !signal.aborted;
}

export function createIdentityReviewRequestLifecycle() {
  let activeController: AbortController | undefined;
  let generation = 0;

  return {
    begin(scope: string) {
      activeController?.abort();
      const controller = new AbortController();
      activeController = controller;
      const requestGeneration = ++generation;
      return {
        signal: controller.signal,
        isCurrent(currentScope: string) {
          return Boolean(scope) && scope === currentScope && requestGeneration === generation && !controller.signal.aborted;
        },
        cancel() {
          if (requestGeneration !== generation) return;
          generation += 1;
          controller.abort();
          activeController = undefined;
        },
      };
    },
  };
}

export function getSelectedIdentityReview<T extends { submissionId: string }>(items: readonly T[], selectedId: string | null) {
  return items.find((item) => item.submissionId === selectedId) ?? null;
}

export function isIdentityReviewPageAttemptCurrent(
  pageKey: string | undefined,
  pageAttempt: number | undefined,
  currentKey: string,
  currentAttempt: number,
) {
  return pageKey === currentKey && pageAttempt === currentAttempt;
}

export function canRevealIdentityReview(status: "pending_review" | "approved" | "rejected") {
  return status === "pending_review";
}

export function resetIdentityReviewCursors() {
  return [undefined] as const;
}
