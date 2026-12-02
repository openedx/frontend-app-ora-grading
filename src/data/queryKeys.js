/**
 * Query and mutation keys, all under ['ora-grading', locationId], so that useIsFetching and
 * useIsMutating can count everything the app has in flight.
 */
const baseKey = (locationId) => ['ora-grading', locationId];

export const queryKeys = {
  base: baseKey,
  initialize: (locationId) => [...baseKey(locationId), 'initialize'],
  submission: (locationId, submissionUUID) => [...baseKey(locationId), 'submission', submissionUUID],
};

export const mutationKeys = {
  base: baseKey,
  setLock: (locationId) => [...baseKey(locationId), 'setLock'],
  submitGrade: (locationId) => [...baseKey(locationId), 'submitGrade'],
  batchUnlock: (locationId) => [...baseKey(locationId), 'batchUnlock'],
  downloadFiles: (locationId) => [...baseKey(locationId), 'downloadFiles'],
};
