import { act, renderHook, waitFor } from '@testing-library/react';

import api from '@src/data/services/lms/api';
import { gradeStatuses, lockStatuses } from '@src/data/services/lms/constants';
import { createWrapper, testLocationId } from '@src/test/renderWithProviders';

import * as hooks from './hooks';

jest.mock('@src/data/services/lms/api', () => ({
  initializeApp: jest.fn(),
  fetchSubmission: jest.fn(),
  lockSubmission: jest.fn(),
  unlockSubmission: jest.fn(),
  batchUnlockSubmissions: jest.fn(),
  updateGrade: jest.fn(),
  fetchSubmissionFiles: jest.fn(),
}));

const initializeData = {
  courseMetadata: { courseId: 'course-id' },
  oraMetadata: {
    name: 'ora-NAAAAMME',
    type: 'individual',
    prompts: [],
    rubricConfig: { feedback: 'optional', criteria: [] },
  },
  submissions: {},
};
const submission = {
  gradeStatus: gradeStatuses.ungraded,
  lockStatus: lockStatuses.unlocked,
  gradeData: null,
  response: { text: 'response', files: [] },
};
const httpError = (status) => Object.assign(new Error(), { response: { status, data: {} } });
const openState = { selection: ['u1', 'u2'], activeIndex: 0, showReview: true };

const setup = (gradingState = openState) => {
  const { wrapper } = createWrapper({ initializeData, gradingState });
  return renderHook(() => hooks.rendererHooks(), { wrapper });
};

describe('ReviewModal hooks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.fetchSubmission.mockResolvedValue(submission);
    api.batchUnlockSubmissions.mockResolvedValue({});
    api.initializeApp.mockResolvedValue(initializeData);
  });

  describe('rendererHooks - returned object:', () => {
    describe('onClose', () => {
      it('opens the confirm modal (and does not unlock) if there is grading progress', () => {
        const { result } = setup({ ...openState, gradingData: { u1: {} } });
        act(() => {
          result.current.onClose();
        });
        expect(result.current.closeConfirmModalProps.isOpen).toEqual(true);
        expect(api.batchUnlockSubmissions).not.toHaveBeenCalled();
      });
      it('closes the review (batch unlock) if there is no grading progress', async () => {
        const { result } = setup();
        act(() => {
          result.current.onClose();
        });
        expect(result.current.closeConfirmModalProps.isOpen).toEqual(false);
        await waitFor(() => expect(api.batchUnlockSubmissions).toHaveBeenCalledWith(testLocationId, ['u1', 'u2']));
        await waitFor(() => expect(result.current.isOpen).toEqual(false));
      });
    });
    describe('isLoading', () => {
      it('is true until the submission is loaded', async () => {
        const { result } = setup();
        expect(result.current.isLoading).toEqual(true);
        await waitFor(() => expect(result.current.isLoading).toEqual(false));
      });
      it('is false once the submission fetch fails with an error status', async () => {
        api.fetchSubmission.mockRejectedValue(httpError(500));
        const { result } = setup();
        expect(result.current.isLoading).toEqual(true);
        await waitFor(() => expect(result.current.isLoading).toEqual(false));
        expect(api.fetchSubmission).toHaveBeenCalledTimes(1);
      });
    });
    test('title is the ora name', () => {
      expect(setup().result.current.title).toEqual('ora-NAAAAMME');
    });
    test('isOpen is the review visibility, defaulted to false', () => {
      expect(setup({}).result.current.isOpen).toEqual(false);
      expect(setup().result.current.isOpen).toEqual(true);
    });
    describe('closeConfirmModalProps', () => {
      const gradingState = { ...openState, gradingData: { u1: {} } };
      test('isOpen starts false', () => {
        expect(setup(gradingState).result.current.closeConfirmModalProps.isOpen).toEqual(false);
      });
      test('onCancel closes the confirm modal without unlocking', () => {
        const { result } = setup(gradingState);
        act(() => {
          result.current.onClose();
        });
        act(() => {
          result.current.closeConfirmModalProps.onCancel();
        });
        expect(result.current.closeConfirmModalProps.isOpen).toEqual(false);
        expect(api.batchUnlockSubmissions).not.toHaveBeenCalled();
      });
      test('onConfirm closes the confirm modal and closes the review', async () => {
        const { result } = setup(gradingState);
        act(() => {
          result.current.onClose();
        });
        act(() => {
          result.current.closeConfirmModalProps.onConfirm();
        });
        expect(result.current.closeConfirmModalProps.isOpen).toEqual(false);
        await waitFor(() => expect(api.batchUnlockSubmissions).toHaveBeenCalledWith(testLocationId, ['u1', 'u2']));
        await waitFor(() => expect(result.current.isOpen).toEqual(false));
      });
    });
  });
});
