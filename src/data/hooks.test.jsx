import { act, renderHook, waitFor } from '@testing-library/react';

import api from '@src/data/services/lms/api';
import { lockStatuses, gradeStatuses } from '@src/data/services/lms/constants';
import { createWrapper, testLocationId } from '@src/test/renderWithProviders';

import { queryKeys } from './queryKeys';
import * as hooks from './hooks';

jest.mock('@src/data/services/lms/api', () => ({
  initializeApp: jest.fn(),
  fetchSubmission: jest.fn(),
}));

const rubricConfig = {
  feedback: 'optional',
  feedbackPrompt: 'prompt',
  criteria: [
    {
      orderNum: 0, name: 'c0', feedback: 'required', options: [],
    },
    {
      orderNum: 1, name: 'c1', feedback: 'disabled', options: [],
    },
  ],
};
const initializeData = {
  courseMetadata: {
    title: 'course', org: 'org', number: '101', courseId: 'course-id',
  },
  oraMetadata: {
    name: 'ora',
    type: 'team',
    prompts: [{ description: 'p1' }],
    fileUploadResponseConfig: 'optional',
    rubricConfig,
  },
  submissions: {
    u2: {
      submissionUUID: 'u2',
      username: 'user2',
      teamName: 'team2',
      gradeStatus: gradeStatuses.graded,
      lockStatus: lockStatuses.unlocked,
      grade: 'x',
      submissionDate: 2,
    },
    u1: {
      submissionUUID: 'u1',
      username: 'user1',
      teamName: 'team1',
      gradeStatus: gradeStatuses.ungraded,
      lockStatus: lockStatuses.locked,
      submissionDate: 1,
    },
  },
};

const renderWith = (hook, options) => {
  const { wrapper, queryClient } = createWrapper(options);
  return { ...renderHook(hook, { wrapper }), queryClient };
};

describe('data hooks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.initializeApp.mockResolvedValue(initializeData);
  });

  describe('useInitializeQuery', () => {
    it('fetches once, even with several observers', async () => {
      const { result } = renderWith(() => [hooks.useInitializeQuery(), hooks.useInitializeQuery()]);
      await waitFor(() => expect(result.current[0].isSuccess).toBe(true));
      expect(result.current[1].data).toEqual(initializeData);
      expect(api.initializeApp).toHaveBeenCalledTimes(1);
    });
    it('does not retry on failure', async () => {
      api.initializeApp.mockRejectedValue(new Error('nope'));
      const { result } = renderWith(() => hooks.useRequests().initialize);
      await waitFor(() => expect(result.current.hasError).toBe(true));
      expect(api.initializeApp).toHaveBeenCalledTimes(1);
    });
  });

  describe('initialize data hooks', () => {
    const useAll = () => ({
      course: hooks.useCourseMetadata(),
      ora: hooks.useOraMetadata(),
      rubric: hooks.useRubricConfig(),
      list: hooks.useSubmissionsList(),
    });
    it('return the old slice defaults until initialize answers', () => {
      api.initializeApp.mockReturnValue(new Promise(() => {}));
      const { result } = renderWith(useAll);
      expect(result.current.course.courseId).toEqual('');
      expect(result.current.ora.name).toEqual('');
      expect(result.current.ora.prompts).toEqual([]);
      expect(result.current.ora.isIndividual).toEqual(false);
      expect(result.current.ora.isTeam).toEqual(false);
      expect(result.current.rubric.config).toEqual(null);
      expect(result.current.rubric.feedbackConfig).toBeUndefined();
      expect(result.current.rubric.feedbackPrompt).toBeUndefined();
      expect(result.current.rubric.criteriaIndices).toEqual([]);
      expect(result.current.rubric.criterionConfig(0)).toBeUndefined();
      expect(result.current.rubric.criterionFeedbackConfig(0)).toBeUndefined();
      expect(result.current.list.listData).toEqual([]);
      expect(result.current.list.isEmptySubmissionData).toEqual(true);
    });
    it('derive values from the initialize data', () => {
      const { result } = renderWith(useAll, { initializeData });
      expect(api.initializeApp).not.toHaveBeenCalled();
      expect(result.current.course).toEqual({
        courseMetadata: initializeData.courseMetadata,
        courseId: 'course-id',
      });
      expect(result.current.ora).toEqual({
        oraMetadata: initializeData.oraMetadata,
        name: 'ora',
        prompts: ['p1'],
        fileUploadResponseConfig: 'optional',
        isIndividual: false,
        isTeam: true,
      });
      const { rubric } = result.current;
      expect(rubric.config).toEqual(rubricConfig);
      expect(rubric.feedbackConfig).toEqual('optional');
      expect(rubric.feedbackPrompt).toEqual('prompt');
      expect(rubric.criteriaIndices).toEqual([0, 1]);
      expect(rubric.criterionConfig(1)).toEqual(rubricConfig.criteria[1]);
      expect(rubric.criterionFeedbackConfig(0)).toEqual('required');
      expect(result.current.list.listData.map(({ submissionUUID }) => submissionUUID))
        .toEqual(['u1', 'u2']);
      expect(result.current.list.listData[0].gradingStatus).toEqual(lockStatuses.locked);
      expect(result.current.list.isEmptySubmissionData).toEqual(false);
    });
    it('report an individual ORA as not a team ORA', () => {
      const { result } = renderWith(() => hooks.useOraMetadata(), {
        initializeData: {
          ...initializeData,
          oraMetadata: { ...initializeData.oraMetadata, type: 'individual' },
        },
      });
      expect(result.current.isIndividual).toEqual(true);
      expect(result.current.isTeam).toEqual(false);
    });
  });

  describe('useRequests().initialize', () => {
    it('is not loaded while refetching, and refetch() fetches again', async () => {
      let resolve;
      const { result } = renderWith(() => hooks.useRequests().initialize, { initializeData });
      expect(result.current.isLoaded).toBe(true);
      api.initializeApp.mockReturnValue(new Promise((res) => {
        resolve = res;
      }));
      act(() => {
        result.current.refetch();
      });
      await waitFor(() => expect(result.current.isFetching).toBe(true));
      expect(result.current.isLoaded).toBe(false);
      expect(result.current.hasError).toBe(false);
      await act(async () => {
        resolve(initializeData);
      });
      await waitFor(() => expect(result.current.isLoaded).toBe(true));
    });
    it('exposes the error status once failed', async () => {
      api.initializeApp.mockRejectedValue({ response: { status: 500 } });
      const { result } = renderWith(() => hooks.useRequests().initialize);
      await waitFor(() => expect(result.current.hasError).toBe(true));
      expect(result.current.errorStatus).toEqual(500);
    });
  });

  describe('useSelectedSubmission', () => {
    it('combines the list entry, the submission query and the draft', () => {
      const gradeData = {
        score: { pointsEarned: 1, pointsPossible: 2 },
        overallFeedback: 'remote',
        criteria: [{ selectedOption: 'a', feedback: 'b' }],
      };
      const submission = {
        gradeStatus: gradeStatuses.graded,
        lockStatus: lockStatuses.unlocked,
        gradeData,
        response: { text: 'hi', files: [] },
      };
      const { result } = renderWith(() => hooks.useSelectedSubmission(), {
        initializeData,
        submissions: { u2: submission },
        gradingState: { selection: ['u1', 'u2'], activeIndex: 1, showReview: true },
      });
      expect(api.fetchSubmission).not.toHaveBeenCalled();
      expect(result.current).toMatchObject({
        submissionUUID: 'u2',
        submission,
        gradeStatus: gradeStatuses.graded,
        lockStatus: lockStatuses.unlocked,
        response: submission.response,
        gradingStatus: gradeStatuses.graded,
        isGrading: false,
        username: 'user2',
        teamName: 'team2',
        userDisplay: 'team2',
        gradeData,
        gradingData: undefined,
        criteriaGradeData: gradeData.criteria,
        score: gradeData.score,
        overallFeedback: 'remote',
      });
      expect(result.current.staticData).not.toHaveProperty('grade');
      expect(result.current.staticData).not.toHaveProperty('gradeStatus');
      expect(result.current.criterionGradeData(0)).toEqual(gradeData.criteria[0]);
      expect(result.current.criterionSelectedOption(0)).toEqual('a');
      expect(result.current.criterionFeedback(0)).toEqual('b');
    });
    it('is empty while no submission is selected', () => {
      const { result } = renderWith(() => hooks.useSelectedSubmission(), { initializeData });
      expect(result.current.submissionUUID).toEqual(null);
      expect(result.current.submission).toBeUndefined();
      expect(result.current.score).toEqual({});
      expect(result.current.criteriaGradeData).toEqual([]);
    });
  });

  describe('useValidation', () => {
    it('does not evaluate criteria while validation is hidden (no draft)', () => {
      const { result } = renderWith(() => hooks.useValidation(), {
        initializeData,
        gradingState: { selection: ['u1'], activeIndex: 0 },
      });
      expect(result.current.show).toBe(false);
      expect(result.current.overallFeedbackIsInvalid).toBe(false);
      expect(result.current.criterionFeedbackIsInvalid(0)).toBe(false);
      expect(result.current.criterionSelectedOptionIsInvalid(0)).toBe(false);
    });
    it('flags invalid fields of a shown draft', () => {
      const draft = {
        showValidation: true,
        overallFeedback: '',
        criteria: [{ feedback: '', selectedOption: '' }, { selectedOption: '' }],
      };
      const { result } = renderWith(() => hooks.useValidation(), {
        initializeData,
        gradingState: { selection: ['u1'], activeIndex: 0, gradingData: { u1: draft } },
      });
      expect(result.current.show).toBe(true);
      expect(result.current.overallFeedbackIsInvalid).toBe(false); // optional
      expect(result.current.criterionFeedbackIsInvalid(0)).toBe(true); // required
      expect(result.current.criterionFeedbackIsInvalid(1)).toBe(false); // disabled
      expect(result.current.criterionSelectedOptionIsInvalid(0)).toBe(false); // no options
    });
    it('tolerates a missing rubric config on every path', () => {
      const draft = { showValidation: true, overallFeedback: '', criteria: [] };
      const { result } = renderWith(() => hooks.useValidation(), {
        initializeData: {
          ...initializeData,
          oraMetadata: { ...initializeData.oraMetadata, rubricConfig: null },
        },
        gradingState: { selection: ['u1'], activeIndex: 0, gradingData: { u1: draft } },
      });
      expect(result.current.show).toBe(true);
      expect(result.current.overallFeedbackIsInvalid).toBe(false);
      expect(result.current.criterionFeedbackIsInvalid(0)).toBe(false);
      expect(result.current.criterionSelectedOptionIsInvalid(0)).toBe(false);
    });
  });

  describe('useNavigation', () => {
    it('reports position in the selection and allows navigation when idle', () => {
      const { result } = renderWith(() => hooks.useNavigation(), {
        initializeData,
        gradingState: { selection: ['u1', 'u2', 'u3'], activeIndex: 1 },
      });
      expect(result.current).toEqual({
        activeIndex: 1,
        selectionLength: 3,
        hasNext: true,
        hasPrev: true,
        allowNavigation: true,
      });
    });
    it('disallows navigation while anything under the app key is fetching', async () => {
      const { result, queryClient } = renderWith(() => hooks.useAllowNavigation(), {
        initializeData,
      });
      expect(result.current).toBe(true);
      act(() => {
        queryClient.fetchQuery({ queryKey: queryKeys.submission(testLocationId, 'x'), queryFn: () => new Promise(() => {}) });
      });
      await waitFor(() => expect(result.current).toBe(false));
    });
  });
});
