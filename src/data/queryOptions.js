/**
 * Options every query and mutation in this app gets. They are set on each query and mutation
 * instead of on the QueryClient, so that they hold no matter which client the app runs under.
 *
 * - retry: false - a refused lock and a 409 on a grade somebody else submitted are expected
 *   answers that drive the UI. Each request is tried once.
 * - retryOnMount: false - a failed query with no data is refetched whenever a new observer
 *   mounts, and the error views are such observers: they would refetch, unmount while it runs,
 *   and loop.
 * - refetchOnMount: false - the same loop for a failed query that does have data (say, the list
 *   reload after closing the review fails): a failed fetch marks the query invalidated, so it is
 *   stale despite staleTime, and each new observer would refetch it. A query with no data (first
 *   load, a new submission key, a fresh mount after gcTime) still fetches on mount.
 * - no refetch on focus or reconnect: a background refetch would change lock and grade status
 *   under the grader.
 * - staleTime: Infinity - several components observe the same query and mount at different
 *   times; a finite stale time makes late mounts refetch (and loop). Refetching is explicit.
 * - gcTime: 0 - nothing is cached: data is dropped as soon as the last observer unmounts.
 */
export const oraQueryOptions = {
  retry: false,
  retryOnMount: false,
  refetchOnMount: false,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
  staleTime: Infinity,
  gcTime: 0,
};

export const oraMutationOptions = { retry: false, gcTime: 0 };
