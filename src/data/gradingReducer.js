import { StrictDict } from '@src/utils';

/**
 * Client-side grading state: which submissions are selected for review, which one is active,
 * whether the review modal and rubric are shown, and the local grading drafts.
 *
 * gradingData: {
 *   <submissionUUID>: {
 *     showValidation: false,
 *     overallFeedback: '',
 *     criteria: [{ feedback: '', selectedOption: '' }],
 *   },
 * }
 */
export const initialState = {
  selection: [],
  activeIndex: null,
  showReview: false,
  showRubric: false,
  gradingData: {},
};

export const actionTypes = StrictDict({
  openReview: 'openReview',
  closeReview: 'closeReview',
  next: 'next',
  prev: 'prev',
  setShowRubric: 'setShowRubric',
  toggleShowRubric: 'toggleShowRubric',
  startGrading: 'startGrading',
  clearGradingData: 'clearGradingData',
  setRubricFeedback: 'setRubricFeedback',
  setCriterionOption: 'setCriterionOption',
  setCriterionFeedback: 'setCriterionFeedback',
  setShowValidation: 'setShowValidation',
});

const mkAction = (type) => (payload) => ({ type, payload });

export const actions = StrictDict({
  /** @param {string[]} submissionUUIDs - ordered list of selected submissions */
  openReview: mkAction(actionTypes.openReview),
  closeReview: mkAction(actionTypes.closeReview),
  next: mkAction(actionTypes.next),
  prev: mkAction(actionTypes.prev),
  /** @param {bool} value */
  setShowRubric: mkAction(actionTypes.setShowRubric),
  toggleShowRubric: mkAction(actionTypes.toggleShowRubric),
  /** @param {{ submissionUUID, gradeData }} payload */
  startGrading: mkAction(actionTypes.startGrading),
  /** @param {{ submissionUUID }} payload */
  clearGradingData: mkAction(actionTypes.clearGradingData),
  /** @param {{ submissionUUID, value }} payload */
  setRubricFeedback: mkAction(actionTypes.setRubricFeedback),
  /** @param {{ submissionUUID, orderNum, value }} payload */
  setCriterionOption: mkAction(actionTypes.setCriterionOption),
  /** @param {{ submissionUUID, orderNum, value }} payload */
  setCriterionFeedback: mkAction(actionTypes.setCriterionFeedback),
  /** @param {{ submissionUUID, value }} payload */
  setShowValidation: mkAction(actionTypes.setShowValidation),
});

/**
 * Overlays the passed data on the gradingData entry for the given submission.
 */
export const updateGradingData = (state, submissionUUID, data) => ({
  ...state,
  gradingData: {
    ...state.gradingData,
    [submissionUUID]: {
      ...(state.gradingData[submissionUUID] || {}),
      ...data,
    },
  },
});

/**
 * Overlays the passed data on the given criterion (by orderNum) of the gradingData entry for
 * the given submission. A no-op if the entry has no criteria.
 */
export const updateCriterion = (state, submissionUUID, orderNum, data) => {
  const entry = state.gradingData[submissionUUID];
  if (!Array.isArray(entry?.criteria)) {
    return state;
  }
  const criteria = [...entry.criteria];
  criteria[orderNum] = { ...entry.criteria[orderNum], ...data };
  return updateGradingData(state, submissionUUID, { ...entry, criteria });
};

export const clearGradingData = (state, submissionUUID) => {
  const gradingData = { ...state.gradingData };
  delete gradingData[submissionUUID];
  return { ...state, gradingData };
};

/**
 * Draft edits only apply to an existing draft (seeded by startGrading). With no draft they are
 * no-ops: a partial entry created here would then win over the seeded draft.
 */
const draftActions = [
  actionTypes.setRubricFeedback,
  actionTypes.setCriterionOption,
  actionTypes.setCriterionFeedback,
  actionTypes.setShowValidation,
];

export const reducer = (state, { type, payload }) => {
  if (draftActions.includes(type) && state.gradingData[payload.submissionUUID] === undefined) {
    return state;
  }
  switch (type) {
    case actionTypes.openReview:
      if (!payload || payload.length === 0) {
        return state;
      }
      return {
        ...state,
        selection: payload,
        activeIndex: 0,
        showReview: true,
      };
    case actionTypes.closeReview:
      // Hide rubric when closing review window
      return { ...state, showReview: false, showRubric: false };
    case actionTypes.next:
      return { ...state, activeIndex: state.activeIndex + 1 };
    case actionTypes.prev:
      return { ...state, activeIndex: state.activeIndex - 1 };
    case actionTypes.setShowRubric:
      return { ...state, showRubric: payload };
    case actionTypes.toggleShowRubric:
      return { ...state, showRubric: !state.showRubric };
    case actionTypes.startGrading: {
      // An existing draft wins over the passed grade data, so this is idempotent.
      const { submissionUUID, gradeData } = payload;
      const existing = state.gradingData[submissionUUID];
      return {
        ...state,
        gradingData: {
          ...state.gradingData,
          [submissionUUID]: {
            showValidation: false,
            ...gradeData,
            ...(existing !== undefined && existing),
          },
        },
      };
    }
    case actionTypes.clearGradingData:
      return clearGradingData(state, payload.submissionUUID);
    case actionTypes.setRubricFeedback:
      return updateGradingData(state, payload.submissionUUID, { overallFeedback: payload.value });
    case actionTypes.setCriterionOption:
      return updateCriterion(
        state,
        payload.submissionUUID,
        payload.orderNum,
        { selectedOption: payload.value },
      );
    case actionTypes.setCriterionFeedback:
      return updateCriterion(
        state,
        payload.submissionUUID,
        payload.orderNum,
        { feedback: payload.value },
      );
    case actionTypes.setShowValidation:
      return updateGradingData(state, payload.submissionUUID, { showValidation: payload.value });
    default:
      return state;
  }
};
