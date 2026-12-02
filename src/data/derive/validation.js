import { feedbackRequirement } from '@src/data/services/lms/constants';

/**
 * Validation derivations over the selected submission's draft (gradingData entry) and the
 * rubric config.
 */

/** @return {bool} - should validation errors be shown? */
export const show = (gradingData) => gradingData?.showValidation || false;

/** @return {bool} - is the overall feedback valid? */
export const overallFeedback = (gradingData, rubricConfig) => !(
  rubricConfig.feedback === feedbackRequirement.required
  && gradingData?.overallFeedback === ''
);

/** @return {bool} - should overall feedback be flagged invalid? */
export const overallFeedbackIsInvalid = (showValidation, overallFeedbackIsValid) => (
  showValidation && !overallFeedbackIsValid
);

/**
 * A criterion with no draft entry (or no draft at all) is not flagged: there is nothing to
 * validate.
 * @return {obj[]} - per-criterion validity: [{ feedback: bool, selectedOption: bool }]
 */
export const criteria = (gradingData, rubricConfig) => rubricConfig.criteria.map(
  (criterion, index) => {
    const entry = gradingData?.criteria?.[index];
    return {
      feedback: !(criterion.feedback === feedbackRequirement.required && entry?.feedback === ''),
      selectedOption: criterion.options.length === 0 || entry?.selectedOption !== '',
    };
  },
);

/** @return {object} - validity of the criterion at orderNum */
export const criterion = (criteriaValidation, orderNum) => criteriaValidation[orderNum];

/** @return {bool} - should the criterion's feedback be flagged invalid? */
export const criterionFeedbackIsInvalid = (showValidation, criterionValidation) => (
  showValidation && !criterionValidation.feedback
);

/** @return {bool} - should the criterion's selected option be flagged invalid? */
export const criterionSelectedOptionIsInvalid = (showValidation, criterionValidation) => (
  showValidation && !criterionValidation.selectedOption
);

/** @return {bool} - is the draft ready to submit? */
export const isValidForSubmit = (overallFeedbackIsValid, criteriaValidation) => (
  !!overallFeedbackIsValid
  && criteriaValidation.every(({ feedback, selectedOption }) => feedback && selectedOption)
);
