import { mutationKeys, queryKeys } from './queryKeys';
import { oraMutationOptions, oraQueryOptions } from './queryOptions';

const locationId = 'test-location-id';

describe('queryKeys', () => {
  it('scopes every key under the app and the ORA location', () => {
    expect(queryKeys.base(locationId)).toEqual(['ora-grading', locationId]);
    expect(queryKeys.initialize(locationId)).toEqual(['ora-grading', locationId, 'initialize']);
    expect(queryKeys.submission(locationId, 'uuid')).toEqual(
      ['ora-grading', locationId, 'submission', 'uuid'],
    );
    expect(mutationKeys.base(locationId)).toEqual(['ora-grading', locationId]);
    ['setLock', 'submitGrade', 'batchUnlock', 'downloadFiles'].forEach((key) => {
      expect(mutationKeys[key](locationId)).toEqual(['ora-grading', locationId, key]);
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
