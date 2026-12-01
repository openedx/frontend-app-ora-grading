import { mutationKeys, queryKeys } from './queryKeys';
import { oraMutationOptions, oraQueryOptions } from './queryOptions';

describe('queryKeys', () => {
  it('scopes every key under the app and the ORA location', () => {
    expect(queryKeys.base()).toEqual(['ora-grading', 'fake-location-id']);
    expect(queryKeys.initialize()).toEqual(['ora-grading', 'fake-location-id', 'initialize']);
    expect(queryKeys.submission('uuid')).toEqual(
      ['ora-grading', 'fake-location-id', 'submission', 'uuid'],
    );
    ['setLock', 'submitGrade', 'batchUnlock', 'downloadFiles'].forEach((key) => {
      expect(mutationKeys[key]()).toEqual(['ora-grading', 'fake-location-id', key]);
    });
  });
});

describe('queryOptions', () => {
  it('never retries, refetches by itself, goes stale, or caches', () => {
    expect(oraQueryOptions).toEqual({
      retry: false,
      retryOnMount: false,
      refetchOnMount: false,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      staleTime: Infinity,
      gcTime: 0,
    });
    expect(oraMutationOptions).toEqual({ retry: false, gcTime: 0 });
  });
});
