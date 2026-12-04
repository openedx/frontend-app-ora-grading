import { act, renderHook, waitFor } from '@testing-library/react';

import api from '@src/data/services/lms/api';
import { lockStatuses, gradeStatuses } from '@src/data/services/lms/constants';
import { createWrapper } from '@src/test/renderWithProviders';

import * as download from './download';
import { useGrading } from './GradingContext';
import {
  useNavigation,
  useRequests,
  useSelectedSubmission,
  useValidation,
} from './hooks';

jest.mock('@src/data/services/lms/api', () => ({
  initializeApp: jest.fn(),
  fetchSubmission: jest.fn(),
  fetchSubmissionFiles: jest.fn(),
  lockSubmission: jest.fn(),
  unlockSubmission: jest.fn(),
  batchUnlockSubmissions: jest.fn(),
  updateGrade: jest.fn(),
}));

// Not the default test location, to prove the provider's location reaches every key and call.
const locationId = 'block-v1:org+course+run+type@openassessment+block@grading-context';

const rubricConfig = {
  feedback: 'required',
  criteria: [
    {
      orderNum: 0, name: 'c0', feedback: 'optional', options: [{ name: 'good' }],
    },
    {
      orderNum: 1, name: 'c1', feedback: 'disabled', options: [{ name: 'fair' }],
    },
  ],
};
const filledGradeData = {
  overallFeedback: '',
  criteria: [
    {
      feedback: '', name: 'c0', orderNum: 0, selectedOption: '',
    },
    { name: 'c1', orderNum: 1, selectedOption: '' },
  ],
};
const listEntry = (submissionUUID) => ({
  submissionUUID,
  username: `user-${submissionUUID}`,
  teamName: `team-${submissionUUID}`,
  dateSubmitted: '1',
  gradeStatus: gradeStatuses.ungraded,
  lockStatus: lockStatuses.unlocked,
});
const initializeData = {
  courseMetadata: {
    title: 'course', org: 'org', number: '101', courseId: 'course-id',
  },
  oraMetadata: {
    name: 'ora', type: 'individual', prompts: [], rubricConfig,
  },
  submissions: { u1: listEntry('u1'), u2: listEntry('u2') },
};
const submission = (overrides = {}) => ({
  gradeStatus: gradeStatuses.ungraded,
  lockStatus: lockStatuses.unlocked,
  gradeData: null,
  response: { text: 'response', files: [] },
  ...overrides,
});
const httpError = (status, data) => Object.assign(new Error(`HTTP ${status}`), {
  response: { status, data },
});
const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const useEverything = () => ({
  grading: useGrading(),
  selected: useSelectedSubmission(),
  requests: useRequests(),
  nav: useNavigation(),
  validation: useValidation(),
});

const setup = (options = {}) => {
  const { wrapper, queryClient } = createWrapper({ locationId, initializeData, ...options });
  const hook = renderHook(useEverything, { wrapper });
  return { ...hook, queryClient };
};

const openAndLoad = async (result, uuids = ['u1', 'u2']) => {
  act(() => {
    result.current.grading.openReview(uuids);
  });
  await waitFor(() => expect(result.current.requests.fetchSubmission.isLoaded).toBe(true));
};

const startGrading = async (result) => {
  act(() => {
    result.current.grading.startGrading();
  });
  await waitFor(() => expect(result.current.requests.setLock.isSuccess).toBe(true));
};

describe('GradingProvider', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.initializeApp.mockResolvedValue(initializeData);
    api.fetchSubmission.mockImplementation(() => Promise.resolve(submission()));
    api.lockSubmission.mockResolvedValue({ lockStatus: lockStatuses.inProgress });
    api.unlockSubmission.mockResolvedValue({});
    api.batchUnlockSubmissions.mockResolvedValue({});
  });

  it('throws if useGrading is used outside of a GradingProvider', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useGrading())).toThrow(/GradingProvider/);
    console.error.mockRestore();
  });

  it('seeds state from gradingState', () => {
    const { result } = setup({
      gradingState: { selection: ['u2'], activeIndex: 0, showRubric: true },
    });
    expect(result.current.grading.selection).toEqual(['u2']);
    expect(result.current.grading.selectedSubmissionUUID).toEqual('u2');
    expect(result.current.grading.showRubric).toEqual(true);
    expect(result.current.grading.showReview).toEqual(false);
  });

  describe('openReview', () => {
    it('shows the review and fetches the selected submission once', async () => {
      const { result } = setup();
      expect(api.fetchSubmission).not.toHaveBeenCalled();
      await openAndLoad(result);
      expect(result.current.grading.showReview).toBe(true);
      expect(api.fetchSubmission).toHaveBeenCalledTimes(1);
      expect(api.fetchSubmission).toHaveBeenCalledWith(locationId, 'u1');
      expect(result.current.selected.submissionUUID).toEqual('u1');
      expect(result.current.selected.username).toEqual('user-u1');
      expect(result.current.selected.response).toEqual(submission().response);
    });
    it('does nothing for an empty selection', () => {
      const { result } = setup();
      act(() => {
        result.current.grading.openReview([]);
      });
      expect(result.current.grading.showReview).toBe(false);
    });
  });

  describe('startGrading', () => {
    it('locks, shows the rubric, and seeds the draft from filled grade data', async () => {
      const { result } = setup();
      await openAndLoad(result);
      await startGrading(result);
      expect(api.lockSubmission).toHaveBeenCalledWith(locationId, 'u1');
      expect(result.current.grading.showRubric).toBe(true);
      expect(result.current.selected.lockStatus).toEqual(lockStatuses.inProgress);
      expect(result.current.selected.isGrading).toBe(true);
      expect(result.current.selected.gradingData).toEqual({
        showValidation: false,
        ...filledGradeData,
      });
      expect(result.current.selected.gradeData).toEqual(filledGradeData);
    });

    it('on a 409, patches lockStatus from the error body after exactly one request', async () => {
      api.lockSubmission.mockRejectedValue(httpError(409, { lockStatus: lockStatuses.locked }));
      const { result } = setup();
      await openAndLoad(result);
      act(() => {
        result.current.grading.startGrading();
      });
      await waitFor(() => expect(result.current.requests.setLock.isError).toBe(true));
      expect(api.lockSubmission).toHaveBeenCalledTimes(1);
      expect(result.current.requests.setLock.errorStatus).toEqual(409);
      expect(result.current.selected.lockStatus).toEqual(lockStatuses.locked);
      expect(result.current.selected.gradingStatus).toEqual(lockStatuses.locked);
      expect(result.current.grading.showRubric).toBe(false);
      expect(result.current.grading.gradingData).toEqual({});
    });

    it('on a 409 with no body, ends as a plain failure and keeps the lock status', async () => {
      api.lockSubmission.mockRejectedValue(httpError(409));
      const { result } = setup();
      await openAndLoad(result);
      act(() => {
        result.current.grading.startGrading();
      });
      await waitFor(() => expect(result.current.requests.setLock.isError).toBe(true));
      expect(api.lockSubmission).toHaveBeenCalledTimes(1);
      expect(result.current.requests.setLock.errorStatus).toEqual(409);
      expect(result.current.selected.lockStatus).toEqual(lockStatuses.unlocked);
      expect(result.current.selected.gradingStatus).toEqual(gradeStatuses.ungraded);
      expect(result.current.nav.allowNavigation).toBe(true);
    });

    it('on a non-409 error, ignores any lockStatus in the body', async () => {
      api.lockSubmission.mockRejectedValue(httpError(500, { lockStatus: lockStatuses.locked }));
      const { result } = setup();
      await openAndLoad(result);
      act(() => {
        result.current.grading.startGrading();
      });
      await waitFor(() => expect(result.current.requests.setLock.isError).toBe(true));
      expect(result.current.requests.setLock.errorStatus).toEqual(500);
      expect(result.current.selected.lockStatus).toEqual(lockStatuses.unlocked);
    });

    it('does not create submission data from a lock response if none is loaded', async () => {
      api.fetchSubmission.mockReturnValue(new Promise(() => {}));
      api.lockSubmission.mockRejectedValue(httpError(409, { lockStatus: lockStatuses.locked }));
      const { result } = setup();
      act(() => {
        result.current.grading.openReview(['u1']);
      });
      act(() => {
        result.current.grading.startGrading();
      });
      await waitFor(() => expect(result.current.requests.setLock.isError).toBe(true));
      expect(result.current.selected.submission).toBeUndefined();
    });

    it('an error with no response ends as a plain failure', async () => {
      api.lockSubmission.mockRejectedValue(new Error('Network Error'));
      const { result } = setup();
      await openAndLoad(result);
      act(() => {
        result.current.grading.startGrading();
      });
      await waitFor(() => expect(result.current.requests.setLock.isError).toBe(true));
      expect(result.current.requests.setLock.isPending).toBe(false);
      expect(result.current.requests.setLock.errorStatus).toBeUndefined();
      expect(result.current.selected.lockStatus).toEqual(lockStatuses.unlocked);
      expect(result.current.nav.allowNavigation).toBe(true);
    });
  });

  describe('cancelGrading', () => {
    it('unlocks, drops the draft and keeps the grade status', async () => {
      const { result } = setup();
      await openAndLoad(result);
      await startGrading(result);
      act(() => {
        result.current.grading.cancelGrading();
      });
      await waitFor(() => expect(result.current.selected.isGrading).toBe(false));
      expect(api.unlockSubmission).toHaveBeenCalledWith(locationId, 'u1');
      expect(result.current.selected.lockStatus).toEqual(lockStatuses.unlocked);
      expect(result.current.selected.gradeStatus).toEqual(gradeStatuses.ungraded);
      expect(result.current.grading.gradingData).toEqual({});
    });
  });

  describe('submitGrade', () => {
    const fillDraft = (result) => {
      act(() => {
        result.current.grading.setRubricFeedback('overall');
      });
      act(() => {
        result.current.grading.setCriterionOption({ orderNum: 0, value: 'good' });
      });
      act(() => {
        result.current.grading.setCriterionOption({ orderNum: 1, value: 'fair' });
      });
      act(() => {
        result.current.grading.setCriterionFeedback({ orderNum: 0, value: 'nice' });
      });
    };

    it('shows validation and sends nothing when the draft is invalid', async () => {
      const { result } = setup();
      await openAndLoad(result);
      await startGrading(result);
      act(() => {
        result.current.grading.submitGrade();
      });
      expect(api.updateGrade).not.toHaveBeenCalled();
      expect(result.current.validation.show).toBe(true);
      expect(result.current.validation.overallFeedbackIsInvalid).toBe(true);
      expect(result.current.validation.criterionSelectedOptionIsInvalid(0)).toBe(true);
      expect(result.current.validation.criterionFeedbackIsInvalid(0)).toBe(false);
    });

    it('on success, patches the grade and drops the draft', async () => {
      const response = {
        gradeData: { score: { pointsEarned: 1, pointsPossible: 2 } },
        gradeStatus: gradeStatuses.graded,
        lockStatus: lockStatuses.unlocked,
      };
      api.updateGrade.mockResolvedValue(response);
      const { result } = setup();
      await openAndLoad(result);
      await startGrading(result);
      fillDraft(result);
      const draft = result.current.selected.gradingData;
      act(() => {
        result.current.grading.submitGrade();
      });
      await waitFor(() => expect(result.current.requests.submitGrade.isSuccess).toBe(true));
      expect(api.updateGrade).toHaveBeenCalledWith(locationId, 'u1', draft);
      expect(result.current.selected.gradeStatus).toEqual(gradeStatuses.graded);
      expect(result.current.selected.isGrading).toBe(false);
      expect(result.current.selected.score).toEqual(response.gradeData.score);
      expect(result.current.grading.gradingData).toEqual({});
    });

    it("on a 409, ends grading with the server's grade data", async () => {
      const serverData = {
        gradeData: { score: { pointsEarned: 2, pointsPossible: 2 }, overallFeedback: 'theirs' },
        gradeStatus: gradeStatuses.graded,
        lockStatus: lockStatuses.unlocked,
      };
      api.updateGrade.mockRejectedValue(httpError(409, serverData));
      const { result } = setup();
      await openAndLoad(result);
      await startGrading(result);
      fillDraft(result);
      act(() => {
        result.current.grading.submitGrade();
      });
      await waitFor(() => expect(result.current.requests.submitGrade.isError).toBe(true));
      expect(api.updateGrade).toHaveBeenCalledTimes(1);
      expect(result.current.requests.submitGrade.errorStatus).toEqual(409);
      expect(result.current.selected.isGrading).toBe(false);
      expect(result.current.selected.gradeData).toEqual(serverData.gradeData);
      expect(result.current.selected.gradeStatus).toEqual(gradeStatuses.graded);
      expect(result.current.selected.overallFeedback).toEqual('theirs');
      expect(result.current.grading.gradingData).toEqual({});
    });

    it('on a 409 with no body, ends grading by unlocking and keeping the grade status', async () => {
      api.updateGrade.mockRejectedValue(httpError(409));
      const { result } = setup();
      await openAndLoad(result);
      await startGrading(result);
      fillDraft(result);
      act(() => {
        result.current.grading.submitGrade();
      });
      await waitFor(() => expect(result.current.requests.submitGrade.isError).toBe(true));
      expect(result.current.selected.isGrading).toBe(false);
      expect(result.current.selected.lockStatus).toEqual(lockStatuses.unlocked);
      expect(result.current.selected.gradeStatus).toEqual(gradeStatuses.ungraded);
      expect(result.current.grading.gradingData).toEqual({});
    });

    it('sends nothing for a team ORA, even with a valid draft', async () => {
      const teamData = {
        ...initializeData,
        oraMetadata: { ...initializeData.oraMetadata, type: 'team' },
      };
      api.initializeApp.mockResolvedValue(teamData);
      const { result } = setup({ initializeData: teamData });
      await openAndLoad(result);
      await startGrading(result);
      fillDraft(result);
      const draft = result.current.selected.gradingData;
      act(() => {
        result.current.grading.submitGrade();
      });
      await act(() => Promise.resolve());
      expect(api.updateGrade).not.toHaveBeenCalled();
      expect(result.current.requests.submitGrade.isIdle).toBe(true);
      expect(result.current.selected.isGrading).toBe(true);
      expect(result.current.selected.gradingData).toEqual(draft);
    });

    it('an error with no response ends as a plain failure, keeping the draft', async () => {
      api.updateGrade.mockRejectedValue(new Error('Network Error'));
      const { result } = setup();
      await openAndLoad(result);
      await startGrading(result);
      fillDraft(result);
      act(() => {
        result.current.grading.submitGrade();
      });
      await waitFor(() => expect(result.current.requests.submitGrade.isError).toBe(true));
      expect(result.current.requests.submitGrade.errorStatus).toBeUndefined();
      expect(result.current.selected.isGrading).toBe(true);
      expect(result.current.selected.gradingData.overallFeedback).toEqual('overall');
      expect(result.current.nav.allowNavigation).toBe(true);
    });
  });

  describe('next and prev', () => {
    it('refetch on every step, and drafts survive', async () => {
      const { result } = setup();
      await openAndLoad(result);
      await startGrading(result);
      act(() => {
        result.current.grading.setRubricFeedback('my draft');
      });
      // From now on the server reports u1 as in progress (we hold the lock).
      api.fetchSubmission.mockImplementation((location, uuid) => Promise.resolve(submission(
        uuid === 'u1' ? { lockStatus: lockStatuses.inProgress } : {},
      )));

      expect(result.current.nav.hasNext).toBe(true);
      expect(result.current.nav.hasPrev).toBe(false);
      act(() => {
        result.current.grading.next();
      });
      expect(result.current.nav.activeIndex).toEqual(1);
      await waitFor(() => expect(result.current.requests.fetchSubmission.isLoaded).toBe(true));
      expect(result.current.selected.submissionUUID).toEqual('u2');
      expect(result.current.selected.isGrading).toBe(false);
      expect(result.current.nav.hasNext).toBe(false);
      expect(result.current.nav.hasPrev).toBe(true);

      act(() => {
        result.current.grading.prev();
      });
      await waitFor(() => expect(result.current.requests.fetchSubmission.isLoaded).toBe(true));
      expect(api.fetchSubmission.mock.calls.map(([, uuid]) => uuid)).toEqual(['u1', 'u2', 'u1']);
      expect(result.current.selected.isGrading).toBe(true);
      expect(result.current.selected.overallFeedback).toEqual('my draft');
      expect(result.current.grading.hasGradingProgress).toBe(true);
    });

    it('reset the download and submit requests, but not the lock request', async () => {
      api.lockSubmission.mockRejectedValue(httpError(409, { lockStatus: lockStatuses.locked }));
      api.updateGrade.mockRejectedValue(new Error('nope'));
      const downloadSpy = jest.spyOn(download, 'downloadFiles')
        .mockRejectedValue(download.DownloadException(['a.pdf']));
      const { result } = setup({ gradingState: { gradingData: {} } });
      await openAndLoad(result);
      act(() => {
        result.current.grading.downloadFiles();
      });
      await waitFor(() => expect(result.current.requests.downloadFiles.isError).toBe(true));
      expect(downloadSpy).toHaveBeenCalledWith({ locationId, submissionUUID: 'u1', username: 'user-u1' });
      expect(result.current.requests.downloadFiles.error.files).toEqual(['a.pdf']);
      act(() => {
        result.current.grading.startGrading();
      });
      await waitFor(() => expect(result.current.requests.setLock.isError).toBe(true));

      act(() => {
        result.current.grading.next();
      });
      expect(result.current.requests.downloadFiles.isIdle).toBe(true);
      expect(result.current.requests.submitGrade.isIdle).toBe(true);
      expect(result.current.requests.setLock.isError).toBe(true);
      downloadSpy.mockRestore();
    });
  });

  describe('with no draft', () => {
    it('draft edits and submitGrade are harmless no-ops', async () => {
      const { result } = setup();
      await openAndLoad(result);
      act(() => {
        result.current.grading.setRubricFeedback('overall');
        result.current.grading.setCriterionOption({ orderNum: 0, value: 'good' });
        result.current.grading.setCriterionFeedback({ orderNum: 0, value: 'nice' });
        result.current.grading.submitGrade();
      });
      expect(result.current.grading.gradingData).toEqual({});
      expect(result.current.validation.show).toBe(false);
      expect(result.current.validation.criterionSelectedOptionIsInvalid(0)).toBe(false);
      expect(api.updateGrade).not.toHaveBeenCalled();
    });
    it('a later startGrading still seeds the full draft', async () => {
      const { result } = setup();
      await openAndLoad(result);
      act(() => {
        result.current.grading.setRubricFeedback('too early');
      });
      await startGrading(result);
      await waitFor(() => expect(result.current.selected.gradingData).toEqual({
        showValidation: false,
        ...filledGradeData,
      }));
    });
  });

  describe('a fetched submission already in progress', () => {
    it('shows the rubric and seeds its draft', async () => {
      api.fetchSubmission.mockResolvedValue(submission({ lockStatus: lockStatuses.inProgress }));
      const { result } = setup();
      await openAndLoad(result);
      await waitFor(() => expect(result.current.grading.showRubric).toBe(true));
      expect(result.current.selected.isGrading).toBe(true);
      expect(result.current.selected.gradingData).toEqual({
        showValidation: false,
        ...filledGradeData,
      });
    });
    it('keeps an existing draft', async () => {
      api.fetchSubmission.mockResolvedValue(submission({ lockStatus: lockStatuses.inProgress }));
      const draft = { showValidation: true, overallFeedback: 'mine', criteria: [] };
      const { result } = setup({ gradingState: { gradingData: { u1: draft } } });
      await openAndLoad(result);
      await waitFor(() => expect(result.current.grading.showRubric).toBe(true));
      expect(result.current.selected.gradingData).toEqual(draft);
    });
  });

  describe('closeReview', () => {
    it('batch-unlocks the selection, closes the review, then refetches initialize', async () => {
      const { result } = setup();
      await waitFor(() => expect(result.current.requests.initialize.isLoaded).toBe(true));
      expect(api.initializeApp).not.toHaveBeenCalled(); // seeded
      await openAndLoad(result);
      act(() => {
        result.current.grading.setShowRubric(true);
      });
      act(() => {
        result.current.grading.closeReview();
      });
      await waitFor(() => expect(api.initializeApp).toHaveBeenCalledTimes(1));
      expect(api.initializeApp).toHaveBeenCalledWith(locationId);
      expect(api.batchUnlockSubmissions).toHaveBeenCalledWith(locationId, ['u1', 'u2']);
      expect(api.batchUnlockSubmissions.mock.invocationCallOrder[0])
        .toBeLessThan(api.initializeApp.mock.invocationCallOrder[0]);
      expect(result.current.grading.showReview).toBe(false);
      expect(result.current.grading.showRubric).toBe(false);
      await waitFor(() => expect(result.current.requests.initialize.isLoaded).toBe(true));
    });
    it('keeps the review open if the batch unlock fails', async () => {
      api.batchUnlockSubmissions.mockRejectedValue(new Error('nope'));
      const { result } = setup();
      await openAndLoad(result);
      act(() => {
        result.current.grading.closeReview();
      });
      await waitFor(() => expect(result.current.requests.batchUnlock.isError).toBe(true));
      expect(result.current.grading.showReview).toBe(true);
      expect(api.initializeApp).not.toHaveBeenCalled();
    });
  });

  describe('allowNavigation', () => {
    it('is false while a mutation is pending', async () => {
      const lock = deferred();
      api.lockSubmission.mockReturnValue(lock.promise);
      const { result } = setup();
      await openAndLoad(result);
      expect(result.current.nav.allowNavigation).toBe(true);
      act(() => {
        result.current.grading.startGrading();
      });
      await waitFor(() => expect(result.current.requests.setLock.isPending).toBe(true));
      expect(result.current.nav.allowNavigation).toBe(false);
      await act(async () => {
        lock.resolve({ lockStatus: lockStatuses.inProgress });
      });
      await waitFor(() => expect(result.current.nav.allowNavigation).toBe(true));
    });
    it('is false while a query is fetching', async () => {
      const fetch = deferred();
      api.fetchSubmission.mockReturnValue(fetch.promise);
      const { result } = setup();
      act(() => {
        result.current.grading.openReview(['u1']);
      });
      await waitFor(() => expect(result.current.requests.fetchSubmission.isFetching).toBe(true));
      expect(result.current.nav.allowNavigation).toBe(false);
      await act(async () => {
        fetch.resolve(submission());
      });
      await waitFor(() => expect(result.current.nav.allowNavigation).toBe(true));
    });
  });

  describe('reloadSubmission', () => {
    it('refetches the selected submission after a failure', async () => {
      api.fetchSubmission.mockRejectedValueOnce(httpError(500));
      const { result } = setup();
      act(() => {
        result.current.grading.openReview(['u1']);
      });
      await waitFor(() => expect(result.current.requests.fetchSubmission.hasError).toBe(true));
      expect(result.current.requests.fetchSubmission.errorStatus).toEqual(500);
      await act(async () => {
        await result.current.requests.fetchSubmission.refetch();
      });
      await waitFor(() => expect(result.current.requests.fetchSubmission.isLoaded).toBe(true));
      expect(api.fetchSubmission).toHaveBeenCalledTimes(2);
      expect(result.current.requests.fetchSubmission.hasError).toBe(false);
    });
  });

  it('reopening the review refetches the submission', async () => {
    const { result } = setup();
    await openAndLoad(result, ['u1']);
    act(() => {
      result.current.grading.closeReview();
    });
    await waitFor(() => expect(result.current.grading.showReview).toBe(false));
    await openAndLoad(result, ['u1']);
    expect(api.fetchSubmission).toHaveBeenCalledTimes(2);
  });
});
