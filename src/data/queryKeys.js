import { locationId } from 'data/constants/app';

/**
 * Query and mutation keys, all under ['ora-grading', locationId], so that useIsFetching and
 * useIsMutating can count everything the app has in flight.
 * They are functions because locationId() reads the current URL.
 */
const baseKey = () => ['ora-grading', locationId()];

export const queryKeys = {
  base: baseKey,
  initialize: () => [...baseKey(), 'initialize'],
  submission: (submissionUUID) => [...baseKey(), 'submission', submissionUUID],
};

export const mutationKeys = {
  base: baseKey,
  setLock: () => [...baseKey(), 'setLock'],
  submitGrade: () => [...baseKey(), 'submitGrade'],
  batchUnlock: () => [...baseKey(), 'batchUnlock'],
  downloadFiles: () => [...baseKey(), 'downloadFiles'],
};
