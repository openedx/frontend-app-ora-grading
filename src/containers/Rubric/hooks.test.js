import { act, renderHook, waitFor } from '@testing-library/react';

import api from '@src/data/services/lms/api';
import { useGrading } from '@src/data/hooks';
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

const submissionUUID = 'submission-uuid';
const rubricConfig = {
  feedback: 'optional',
  feedbackPrompt: 'Overall prompt',
  criteria: [
    {
      orderNum: 0, name: 'c0', feedback: 'optional', options: [{ name: 'a', label: 'A', points: 1 }],
    },
    {
      orderNum: 1, name: 'c1', feedback: 'optional', options: [{ name: 'b', label: 'B', points: 1 }],
    },
    {
      orderNum: 2, name: 'c2', feedback: 'optional', options: [{ name: 'c', label: 'C', points: 1 }],
    },
  ],
};
const initializeData = {
  courseMetadata: { courseId: 'course-id' },
  oraMetadata: {
    name: 'ora', type: 'individual', prompts: [], rubricConfig,
  },
  submissions: { [submissionUUID]: { submissionUUID, username: 'user' } },
};
const draft = {
  overallFeedback: 'overall',
  criteria: rubricConfig.criteria.map(({ name, orderNum, options }) => ({
    name, orderNum, feedback: '', selectedOption: options[0].name,
  })),
};
const gradingState = {
  selection: [submissionUUID],
  activeIndex: 0,
  showReview: true,
  gradingData: { [submissionUUID]: draft },
};
const inProgress = {
  lockStatus: lockStatuses.inProgress,
  gradeStatus: gradeStatuses.ungraded,
  gradeData: {},
};
const unlocked = {
  lockStatus: lockStatuses.unlocked,
  gradeStatus: gradeStatuses.ungraded,
  gradeData: {},
};

const teamInitializeData = {
  ...initializeData,
  oraMetadata: { ...initializeData.oraMetadata, type: 'team' },
};

const renderRubricHooks = ({ submission = inProgress, isTeam = false } = {}) => {
  const { wrapper } = createWrapper({
    initializeData: isTeam ? teamInitializeData : initializeData,
    submissions: { [submissionUUID]: submission },
    gradingState,
  });
  return renderHook(() => ({ hook: hooks.rendererHooks(), grading: useGrading() }), { wrapper });
};

describe('Rubric hooks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('rendererHooks', () => {
    describe('criteria', () => {
      it('maps the rubric criteria indices to criterion props with isGrading', () => {
        const { result } = renderRubricHooks();
        expect(result.current.hook.criteria).toEqual([0, 1, 2].map((index) => ({
          isGrading: true,
          key: index,
          orderNum: index,
        })));
      });
      it('passes isGrading false when not grading', () => {
        const { result } = renderRubricHooks({ submission: unlocked });
        expect(result.current.hook.criteria.map(({ isGrading }) => isGrading))
          .toEqual([false, false, false]);
      });
    });

    describe('showFooter', () => {
      it('is false when neither grading nor completed', () => {
        const { result } = renderRubricHooks({ submission: unlocked });
        expect(result.current.hook.showFooter).toEqual(false);
      });
      it('is true while grading', () => {
        const { result } = renderRubricHooks();
        expect(result.current.hook.showFooter).toEqual(true);
      });
      it('is true once the grade is submitted', async () => {
        api.updateGrade.mockResolvedValue({ ...unlocked, gradeStatus: gradeStatuses.graded });
        const { result } = renderRubricHooks();
        act(() => {
          result.current.hook.buttonProps.onClick();
        });
        await waitFor(() => expect(result.current.hook.buttonProps.state)
          .toEqual(hooks.ButtonStates.complete));
        expect(result.current.grading.requests.submitGrade.isSuccess).toEqual(true);
        expect(result.current.hook.showFooter).toEqual(true);
      });
    });

    describe('buttonProps', () => {
      it('disables the pending and complete states', () => {
        const { result } = renderRubricHooks();
        expect(result.current.hook.buttonProps.disabledStates).toEqual([
          hooks.ButtonStates.pending,
          hooks.ButtonStates.complete,
        ]);
      });
      it('is not disabled for an individual ORA', () => {
        const { result } = renderRubricHooks();
        expect(result.current.hook.buttonProps.disabled).toEqual(false);
      });
      it('is disabled for a team ORA', () => {
        const { result } = renderRubricHooks({ isTeam: true });
        expect(result.current.hook.buttonProps.disabled).toEqual(true);
      });
      it('starts in the default state', () => {
        const { result } = renderRubricHooks();
        expect(result.current.hook.buttonProps.state).toEqual(hooks.ButtonStates.default);
      });
      it('is pending while the grade request is pending', async () => {
        api.updateGrade.mockReturnValue(new Promise(() => {}));
        const { result } = renderRubricHooks();
        act(() => {
          result.current.hook.buttonProps.onClick();
        });
        await waitFor(() => expect(result.current.hook.buttonProps.state)
          .toEqual(hooks.ButtonStates.pending));
      });
      it('is pending while the lock request is pending', async () => {
        api.unlockSubmission.mockReturnValue(new Promise(() => {}));
        const { result } = renderRubricHooks();
        act(() => {
          result.current.grading.cancelGrading();
        });
        await waitFor(() => expect(result.current.hook.buttonProps.state)
          .toEqual(hooks.ButtonStates.pending));
      });
      describe('onClick', () => {
        it('submits the grade', async () => {
          api.updateGrade.mockResolvedValue({ ...unlocked, gradeStatus: gradeStatuses.graded });
          const { result } = renderRubricHooks();
          act(() => {
            result.current.hook.buttonProps.onClick();
          });
          await waitFor(() => expect(api.updateGrade).toHaveBeenCalledTimes(1));
          expect(api.updateGrade).toHaveBeenCalledWith(
            testLocationId,
            submissionUUID,
            { ...draft, showValidation: false },
          );
        });
        it('submits nothing for a team ORA', async () => {
          const { result } = renderRubricHooks({ isTeam: true });
          act(() => {
            result.current.hook.buttonProps.onClick();
          });
          // Give a mutation the chance to start, then prove none did.
          await act(() => Promise.resolve());
          expect(api.updateGrade).not.toHaveBeenCalled();
          expect(result.current.grading.requests.submitGrade.isIdle).toBe(true);
          expect(result.current.hook.buttonProps.state).toEqual(hooks.ButtonStates.default);
        });
      });
    });
  });
});
