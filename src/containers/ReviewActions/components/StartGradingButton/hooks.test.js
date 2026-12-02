import { act, renderHook, waitFor } from '@testing-library/react';

import { formatMessage } from '@src/testUtils';
import api from '@src/data/services/lms/api';
import { gradeStatuses, gradingStatuses, lockStatuses } from '@src/data/services/lms/constants';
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

let hook;
const testValue = 'my-test-value';

const intl = { formatMessage };
const startGrading = jest.fn();
const cancelGrading = jest.fn();
const deferred = () => {
  let resolve;
  const promise = new Promise((res) => {
    resolve = res;
  });
  return { promise, resolve };
};

describe('Start Grading Button hooks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  describe('buttonArgs', () => {
    const props = {
      intl,
      startGrading,
      overrideGradeState: { setShow: jest.fn() },
      stopGradingState: { setShow: jest.fn() },
      gradingStatus: gradingStatuses.ungraded,
      isPending: false,
    };
    test('disabled is the isPending arg', () => {
      expect(hooks.buttonArgs(props).disabled).toEqual(false);
      expect(hooks.buttonArgs({ ...props, isPending: true }).disabled).toEqual(true);
    });
    const testStatusConfig = (status) => {
      describe(`status config for ${status} submissions`, () => {
        beforeEach(() => {
          hook = hooks.buttonArgs({ ...props, gradingStatus: status });
        });
        it('loads configured iconAfter', () => {
          expect(hook.iconAfter).toEqual(hooks.buttonConfig[status].iconAfter);
        });
        it('loads and formats label from config', () => {
          expect(hook.children).toEqual(formatMessage(hooks.buttonConfig[status].label));
        });
        describe('onClick', () => {
          if (status === gradingStatuses.inProgress) {
            it('shows the confirm stop-grading modal', () => {
              hook.onClick();
              expect(props.stopGradingState.setShow).toHaveBeenCalledWith(true);
              expect(startGrading).not.toHaveBeenCalled();
            });
          } else if (status === gradingStatuses.graded) {
            it('shows the confirm override-grade modal', () => {
              hook.onClick();
              expect(props.overrideGradeState.setShow).toHaveBeenCalledWith(true);
              expect(startGrading).not.toHaveBeenCalled();
            });
          } else {
            it('starts grading', () => {
              hook.onClick();
              expect(startGrading).toHaveBeenCalled();
            });
          }
        });
      });
    };
    testStatusConfig(gradingStatuses.ungraded);
    testStatusConfig(gradingStatuses.graded);
    testStatusConfig(gradingStatuses.inProgress);
  });
  describe('overrideGradeArgs', () => {
    const props = { show: 'test-show', setShow: jest.fn() };
    beforeEach(() => {
      hook = hooks.overrideGradeArgs({ startGrading, overrideGradeState: props });
    });
    test('isOpen returns the override grade show state', () => {
      expect(hook.isOpen).toEqual(props.show);
    });
    test('onCancel: sets override grade show state to false', () => {
      hook.onCancel();
      expect(props.setShow).toHaveBeenCalledWith(false);
      expect(startGrading).not.toHaveBeenCalled();
    });
    test('onConfirm: sets override grade show state to false and starts grading', () => {
      hook.onConfirm();
      expect(props.setShow).toHaveBeenCalledWith(false);
      expect(startGrading).toHaveBeenCalled();
    });
  });
  describe('stopGradingArgs', () => {
    const props = { show: 'test-show', setShow: jest.fn() };
    beforeEach(() => {
      hook = hooks.stopGradingArgs({
        cancelGrading,
        isGraded: testValue,
        stopGradingState: props,
      });
    });
    test('isOpen returns the stop grading show state', () => {
      expect(hook.isOpen).toEqual(props.show);
    });
    test('onCancel: sets stop grading show state to false', () => {
      hook.onCancel();
      expect(props.setShow).toHaveBeenCalledWith(false);
      expect(cancelGrading).not.toHaveBeenCalled();
    });
    test('onConfirm: sets stop grading show state to false and cancels grading', () => {
      hook.onConfirm();
      expect(props.setShow).toHaveBeenCalledWith(false);
      expect(cancelGrading).toHaveBeenCalled();
    });
    test('isOverride is set to isGraded arg', () => {
      expect(hook.isOverride).toEqual(testValue);
    });
  });

  describe('buttonHooks', () => {
    const setup = ({ gradeStatus, lockStatus }) => {
      const { wrapper } = createWrapper({
        initializeData: {
          submissions: {},
          oraMetadata: { name: 'ora', rubricConfig: { feedback: 'optional', criteria: [] } },
        },
        gradingState: { selection: ['u1'], activeIndex: 0, showReview: true },
        submissions: {
          u1: {
            gradeStatus, lockStatus, gradeData: null, response: { text: '', files: [] },
          },
        },
      });
      return renderHook(() => hooks.buttonHooks({ intl }), { wrapper });
    };

    it('returns only hide if the submission is locked', () => {
      const { result } = setup({
        gradeStatus: gradeStatuses.ungraded, lockStatus: lockStatuses.locked,
      });
      expect(result.current).toEqual({ hide: true });
    });
    it('does not hide otherwise, and both modals start closed', () => {
      const { result } = setup({
        gradeStatus: gradeStatuses.ungraded, lockStatus: lockStatuses.unlocked,
      });
      expect(result.current.hide).toEqual(false);
      expect(result.current.overrideGradeArgs.isOpen).toEqual(false);
      expect(result.current.stopGradingArgs.isOpen).toEqual(false);
      expect(result.current.buttonArgs.children).toEqual(
        formatMessage(hooks.buttonConfig[gradingStatuses.ungraded].label),
      );
    });
    it('stopGradingArgs.isOverride is true iff the submission is graded', () => {
      expect(setup({
        gradeStatus: gradeStatuses.ungraded, lockStatus: lockStatuses.inProgress,
      }).result.current.stopGradingArgs.isOverride).toEqual(false);
      expect(setup({
        gradeStatus: gradeStatuses.graded, lockStatus: lockStatuses.inProgress,
      }).result.current.stopGradingArgs.isOverride).toEqual(true);
    });
    it('opens the override modal from the button, for a graded submission', () => {
      const { result } = setup({
        gradeStatus: gradeStatuses.graded, lockStatus: lockStatuses.unlocked,
      });
      act(() => {
        result.current.buttonArgs.onClick();
      });
      expect(result.current.overrideGradeArgs.isOpen).toEqual(true);
    });
    it('opens the stop grading modal from the button, while in progress', () => {
      const { result } = setup({
        gradeStatus: gradeStatuses.ungraded, lockStatus: lockStatuses.inProgress,
      });
      act(() => {
        result.current.buttonArgs.onClick();
      });
      expect(result.current.stopGradingArgs.isOpen).toEqual(true);
    });
    it('the button is disabled while the lock request is pending', async () => {
      const lock = deferred();
      api.lockSubmission.mockReturnValue(lock.promise);
      const { result } = setup({
        gradeStatus: gradeStatuses.ungraded, lockStatus: lockStatuses.unlocked,
      });
      expect(result.current.buttonArgs.disabled).toEqual(false);
      act(() => {
        result.current.buttonArgs.onClick();
      });
      await waitFor(() => expect(result.current.buttonArgs.disabled).toEqual(true));
      expect(api.lockSubmission).toHaveBeenCalledWith(testLocationId, 'u1');
      await act(async () => {
        lock.resolve({ lockStatus: lockStatuses.inProgress });
      });
      await waitFor(() => expect(result.current.buttonArgs.disabled).toEqual(false));
    });
  });
});
