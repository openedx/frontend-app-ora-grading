import { feedbackRequirement, oraTypes } from '@src/data/services/lms/constants';

/**
 * Values used until the initialize query has answered.
 */
export const defaults = {
  courseMetadata: {
    name: '',
    number: '',
    org: '',
    courseId: '',
  },
  oraMetadata: {
    prompts: [],
    name: '',
    type: '',
    rubricConfig: null,
  },
  submissions: {},
};

/**
 * @param {object} courseMetadata
 * @return {string} - course id
 */
export const courseId = (courseMetadata) => courseMetadata.courseId;

/**
 * ORA metadata derivations, each taking the oraMetadata object.
 */
export const ora = {
  /** @return {string} - ORA name */
  name: (oraMetadata) => oraMetadata.name,
  /** @return {string[]} - list of ORA prompt descriptions */
  prompts: (oraMetadata) => (
    oraMetadata.prompts ? oraMetadata.prompts.map((oraPrompt) => oraPrompt.description) : []
  ),
  /** @return {string} - file upload response config */
  fileUploadResponseConfig: (oraMetadata) => oraMetadata.fileUploadResponseConfig,
  /** @return {bool} - is the ORA an individual ORA? */
  isIndividual: (oraMetadata) => oraMetadata.type === oraTypes.individual,
  /** @return {bool} - is the ORA a team ORA? (false until the initialize query answers) */
  isTeam: (oraMetadata) => oraMetadata.type === oraTypes.team,
};

/**
 * Rubric config derivations. `config` takes the oraMetadata; the rest take the rubric config.
 * All of them tolerate a missing (null or undefined) rubric config.
 */
export const rubric = {
  /** @return {object} - rubric config object */
  config: (oraMetadata) => oraMetadata?.rubricConfig,
  /** @return {bool} - has a rubric config been loaded? */
  hasConfig: (config) => config !== undefined && config !== null,
  /** @return {string} - rubric-level feedback config string */
  feedbackConfig: (config) => config?.feedback,
  /** @return {string} - rubric-level feedback prompt */
  feedbackPrompt: (config) => config?.feedbackPrompt,
  /** @return {obj[]} - criterion config objects ([] if none) */
  criteria: (config) => config?.criteria ?? [],
  /** @return {obj} - config for the criterion at the given index (orderNum) */
  criterionConfig: (config, orderNum) => rubric.criteria(config)[orderNum],
  /** @return {string} - feedback config for the criterion at the given index (orderNum) */
  criterionFeedbackConfig: (config, orderNum) => rubric.criterionConfig(config, orderNum)?.feedback,
  /** @return {number[]} - list of rubric criteria indices */
  criteriaIndices: (config) => rubric.criteria(config).map(({ orderNum }) => orderNum),
};

/**
 * Returns true iff the passed feedback value is required or optional
 * @return {bool} - should include feedback?
 */
export const shouldIncludeFeedback = (feedback) => [
  feedbackRequirement.required,
  feedbackRequirement.optional,
].includes(feedback);

/**
 * Take the current grade data and, if it has no criteria, fill it with empty values based on
 * the rubric config.
 * @param {object} rubricConfig
 * @param {object} data - grade data
 * @return {object} - filled grade data
 */
export const fillGradeData = (rubricConfig, data) => {
  if (!rubric.hasConfig(rubricConfig) || Array.isArray(data?.criteria)) {
    return data;
  }

  const feedbackConfig = rubric.feedbackConfig(rubricConfig);
  const criteria = rubric.criteria(rubricConfig);

  const overallFeedback = (
    shouldIncludeFeedback(feedbackConfig) && { overallFeedback: '' }
  );
  const criteriaFeedback = (feedback) => (
    shouldIncludeFeedback(feedback) && { feedback: '' }
  );

  const gradeData = { ...overallFeedback };
  gradeData.criteria = criteria.map(({ feedback, name, orderNum }) => ({
    ...criteriaFeedback(feedback),
    name,
    orderNum,
    selectedOption: '',
  }));
  return gradeData;
};
