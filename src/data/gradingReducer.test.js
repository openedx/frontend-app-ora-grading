import {
  actions,
  clearGradingData,
  initialState,
  reducer,
  updateCriterion,
  updateGradingData,
} from './gradingReducer';

describe('gradingReducer', () => {
  describe('initialState', () => {
    it('has an empty selection, no active index, nothing shown and no drafts', () => {
      expect(initialState).toEqual({
        selection: [],
        activeIndex: null,
        showReview: false,
        showRubric: false,
        gradingData: {},
      });
    });
  });

  const submissionUUID = 'test-submission-uuid';
  const orderNum = 1;
  const criterion = { unique: 'criterion-data' };
  const criteria = [{ some: 'test-data' }, criterion, { other: 'fake-data' }];
  const baseGradingData = { fakeID: { some: 'test-data' } };
  const gradingData = { unique: 'submission-grading-data', criteria };
  const testState = {
    ...initialState,
    selection: ['a', 'b', 'c'],
    activeIndex: 1,
    gradingData: { ...baseGradingData, [submissionUUID]: gradingData },
  };
  const testValue = 'my-test-value';
  const testData = { unique: 'test-data' };

  describe('helpers', () => {
    test('updateGradingData overlays data on the given submission entry', () => {
      expect(updateGradingData(testState, submissionUUID, testData)).toEqual({
        ...testState,
        gradingData: {
          ...baseGradingData,
          [submissionUUID]: { ...gradingData, ...testData },
        },
      });
      expect(
        updateGradingData({ ...testState, gradingData: baseGradingData }, submissionUUID, testData),
      ).toEqual({
        ...testState,
        gradingData: { ...baseGradingData, [submissionUUID]: testData },
      });
    });
    test('updateCriterion overlays data on the given criterion', () => {
      expect(updateCriterion(testState, submissionUUID, orderNum, testData)).toEqual({
        ...testState,
        gradingData: {
          ...baseGradingData,
          [submissionUUID]: {
            ...gradingData,
            criteria: [criteria[0], { ...criterion, ...testData }, criteria[2]],
          },
        },
      });
    });
    test('clearGradingData drops the given submission entry', () => {
      expect(clearGradingData(testState, submissionUUID).gradingData).toEqual(baseGradingData);
    });
  });

  describe('reducer', () => {
    it('returns the state for unknown actions', () => {
      expect(reducer(testState, { type: 'unknown' })).toBe(testState);
    });
    describe('openReview', () => {
      it('loads the selection, sets activeIndex to 0 and shows the review', () => {
        const uuids = ['x', 'y'];
        expect(reducer(testState, actions.openReview(uuids))).toEqual({
          ...testState,
          selection: uuids,
          activeIndex: 0,
          showReview: true,
        });
      });
      it('does nothing for an empty selection', () => {
        expect(reducer(testState, actions.openReview([]))).toBe(testState);
        expect(reducer(testState, actions.openReview(undefined))).toBe(testState);
      });
    });
    describe('closeReview', () => {
      it('hides the review and the rubric, keeping drafts', () => {
        const state = { ...testState, showReview: true, showRubric: true };
        expect(reducer(state, actions.closeReview())).toEqual({
          ...testState,
          showReview: false,
          showRubric: false,
        });
      });
    });
    test('next increments activeIndex', () => {
      expect(reducer(testState, actions.next()).activeIndex).toEqual(2);
    });
    test('prev decrements activeIndex', () => {
      expect(reducer(testState, actions.prev()).activeIndex).toEqual(0);
    });
    test('next and prev keep drafts', () => {
      const state = reducer(reducer(testState, actions.next()), actions.prev());
      expect(state.gradingData).toEqual(testState.gradingData);
    });
    test('setShowRubric loads showRubric from payload', () => {
      expect(reducer(testState, actions.setShowRubric(true)).showRubric).toEqual(true);
      expect(reducer(testState, actions.setShowRubric(false)).showRubric).toEqual(false);
    });
    test('toggleShowRubric flips showRubric', () => {
      expect(reducer(testState, actions.toggleShowRubric()).showRubric).toEqual(true);
      expect(
        reducer({ ...testState, showRubric: true }, actions.toggleShowRubric()).showRubric,
      ).toEqual(false);
    });
    describe('startGrading', () => {
      const action = actions.startGrading({ submissionUUID, gradeData: testData });
      it('seeds the draft w/ showValidation: false, overlaying an existing draft', () => {
        expect(reducer(testState, action).gradingData).toEqual({
          ...testState.gradingData,
          [submissionUUID]: { showValidation: false, ...testData, ...gradingData },
        });
        expect(reducer({ ...testState, gradingData: {} }, action).gradingData).toEqual({
          [submissionUUID]: { showValidation: false, ...testData },
        });
      });
      it('is idempotent', () => {
        const once = reducer({ ...testState, gradingData: {} }, action);
        expect(reducer(once, action)).toEqual(once);
      });
    });
    test('clearGradingData drops the draft', () => {
      expect(
        reducer(testState, actions.clearGradingData({ submissionUUID })).gradingData,
      ).toEqual(baseGradingData);
    });
    test('setRubricFeedback loads overallFeedback', () => {
      expect(
        reducer(testState, actions.setRubricFeedback({ submissionUUID, value: testValue })),
      ).toEqual(updateGradingData(testState, submissionUUID, { overallFeedback: testValue }));
    });
    test('setShowValidation loads showValidation', () => {
      expect(
        reducer(testState, actions.setShowValidation({ submissionUUID, value: true })),
      ).toEqual(updateGradingData(testState, submissionUUID, { showValidation: true }));
    });
    test('setCriterionOption loads selectedOption by orderNum', () => {
      expect(
        reducer(testState, actions.setCriterionOption({ submissionUUID, orderNum, value: testValue })),
      ).toEqual(updateCriterion(testState, submissionUUID, orderNum, { selectedOption: testValue }));
    });
    test('setCriterionFeedback loads feedback by orderNum', () => {
      expect(
        reducer(testState, actions.setCriterionFeedback({ submissionUUID, orderNum, value: testValue })),
      ).toEqual(updateCriterion(testState, submissionUUID, orderNum, { feedback: testValue }));
    });
    describe('with no draft for the submission', () => {
      const noDraft = { ...testState, gradingData: baseGradingData };
      const payload = { submissionUUID, orderNum, value: testValue };
      [
        'setRubricFeedback',
        'setShowValidation',
        'setCriterionOption',
        'setCriterionFeedback',
      ].forEach((action) => {
        test(`${action} is a no-op`, () => {
          expect(reducer(noDraft, actions[action](payload))).toBe(noDraft);
        });
      });
      test('criterion edits are no-ops on a draft without criteria', () => {
        const state = { ...testState, gradingData: { [submissionUUID]: { showValidation: false } } };
        expect(reducer(state, actions.setCriterionOption(payload))).toBe(state);
        expect(reducer(state, actions.setCriterionFeedback(payload))).toBe(state);
      });
    });
  });
});
