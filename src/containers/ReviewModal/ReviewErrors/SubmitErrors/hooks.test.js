import { act, renderHook, waitFor } from '@testing-library/react';

import { formatMessage } from '@src/testUtils';
import api from '@src/data/services/lms/api';
import { useGrading, useRequests } from '@src/data/hooks';
import { ErrorStatuses } from '@src/data/constants/requests';
import { gradeStatuses, lockStatuses } from '@src/data/services/lms/constants';
import { keyStore } from '@src/utils';
import { createWrapper } from '@src/test/renderWithProviders';

import messages from './messages';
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

const hookKeys = keyStore(hooks);
const intl = { formatMessage };
const submitGrade = jest.fn();
const httpError = (status) => Object.assign(new Error(), { response: { status, data: {} } });
let hook;

describe('Review Modal Submit Error hooks', () => {
  beforeEach(jest.clearAllMocks);
  describe('badRequestError', () => {
    beforeEach(() => {
      hook = hooks.badRequestError({ submitGrade });
    });
    it('returns messages from gradeNotSubmitted error messages', () => {
      expect(hook.headingMessage).toEqual(messages.gradeNotSubmittedHeading);
      expect(hook.contentMessage).toEqual(messages.gradeNotSubmittedContent);
    });
    test('onClick, submits the grade', () => {
      hook.confirm.onClick();
      expect(submitGrade).toHaveBeenCalledWith();
    });
    it('provides a confirm resubmitGrade message', () => {
      expect(hook.confirm.message).toEqual(messages.resubmitGrade);
    });
  });
  describe('conflictError', () => {
    beforeEach(() => {
      hook = hooks.conflictError({ submitGrade });
    });
    it('returns messages from errorSubmittingGrade error messages', () => {
      expect(hook.headingMessage).toEqual(messages.errorSubmittingGradeHeading);
      expect(hook.contentMessage).toEqual(messages.errorSubmittingGradeContent);
    });
    it('does not provide a confirm action', () => {
      expect(hook.confirm).toEqual(undefined);
    });
  });
  test('defaultError returns badRequestError', () => {
    expect(hooks.defaultError).toEqual(hooks.badRequestError);
  });
  describe('errorProps', () => {
    const mockedError = (args) => ({ mockedError: args });
    const mockError = (hookKey) => {
      jest.spyOn(hooks, hookKey).mockImplementationOnce(mockedError);
    };
    test('on bad request, returns badRequestError', () => {
      mockError(hookKeys.badRequestError);
      expect(
        hooks.errorProps({ submitGrade, errorStatus: ErrorStatuses.badRequest }),
      ).toEqual(mockedError({ submitGrade }));
    });
    test('on conflict, returns conflictError', () => {
      mockError(hookKeys.conflictError);
      expect(
        hooks.errorProps({ submitGrade, errorStatus: ErrorStatuses.conflict }),
      ).toEqual(mockedError({ submitGrade }));
    });
    test('on unhandled error type, returns defaultError', () => {
      mockError(hookKeys.defaultError);
      expect(
        hooks.errorProps({ submitGrade, errorStatus: 'fake-status' }),
      ).toEqual(mockedError({ submitGrade }));
    });
  });

  describe('rendererHooks', () => {
    const setup = () => {
      const { wrapper } = createWrapper({
        initializeData: {
          submissions: {},
          oraMetadata: { name: 'ora', rubricConfig: { feedback: 'optional', criteria: [] } },
        },
        gradingState: { selection: ['u1'], activeIndex: 0, showReview: true },
        submissions: {
          u1: {
            gradeStatus: gradeStatuses.ungraded,
            lockStatus: lockStatuses.inProgress,
            gradeData: null,
            response: { text: 'response', files: [] },
          },
        },
      });
      return renderHook(() => ({
        hook: hooks.rendererHooks({ intl }),
        requests: useRequests(),
        grading: useGrading(),
      }), { wrapper });
    };
    const submitAndFail = async (error) => {
      api.updateGrade.mockRejectedValue(error);
      const rendered = setup();
      await waitFor(() => expect(rendered.result.current.grading.gradingData.u1).toBeDefined());
      act(() => {
        rendered.result.current.grading.submitGrade();
      });
      await waitFor(() => expect(rendered.result.current.requests.submitGrade.isError).toBe(true));
      return rendered;
    };

    it('returns only a false show value if there is no error status', async () => {
      const { result } = setup();
      expect(result.current.hook).toEqual({ show: false });
      const rendered = await submitAndFail(new Error('Network Error'));
      expect(rendered.result.current.hook).toEqual({ show: false });
    });
    describe('with a bad request error status', () => {
      let result;
      beforeEach(async () => {
        ({ result } = await submitAndFail(httpError(ErrorStatuses.badRequest)));
      });
      test('shows', () => {
        expect(result.current.hook.show).toEqual(true);
      });
      test('cancel provides the dismiss message, and resets the submit request', async () => {
        expect(result.current.hook.reviewActions.cancel.message).toEqual(messages.dismiss);
        act(() => {
          result.current.hook.reviewActions.cancel.onClick();
        });
        await waitFor(() => expect(result.current.requests.submitGrade.isIdle).toBe(true));
        expect(result.current.hook).toEqual({ show: false });
      });
      test('confirm resubmits the grade', async () => {
        expect(result.current.hook.reviewActions.confirm.message).toEqual(messages.resubmitGrade);
        act(() => {
          result.current.hook.reviewActions.confirm.onClick();
        });
        await waitFor(() => expect(api.updateGrade).toHaveBeenCalledTimes(2));
      });
      test('loads headingMessage and formats contentMessage', () => {
        expect(result.current.hook.headingMessage).toEqual(messages.gradeNotSubmittedHeading);
        expect(result.current.hook.content).toEqual(
          formatMessage(messages.gradeNotSubmittedContent),
        );
      });
    });
    describe('with a conflict error status', () => {
      it('has no confirm action, and conflict messages', async () => {
        const { result } = await submitAndFail(httpError(ErrorStatuses.conflict));
        expect(result.current.hook.show).toEqual(true);
        expect(result.current.hook.reviewActions.confirm).toEqual(undefined);
        expect(result.current.hook.reviewActions.cancel.message).toEqual(messages.dismiss);
        expect(result.current.hook.headingMessage).toEqual(messages.errorSubmittingGradeHeading);
        expect(result.current.hook.content).toEqual(
          formatMessage(messages.errorSubmittingGradeContent),
        );
      });
    });
  });
});
