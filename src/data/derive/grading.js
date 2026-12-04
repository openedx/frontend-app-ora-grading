import { lockStatuses } from '@src/data/services/lms/constants';

/*************************************************
 * Selection / navigation
 *************************************************/

/**
 * Returns the submissionUUID at the active index of the selection.
 * @param {string[]} selection - ordered list of selected submissionUUIDs
 * @param {number} activeIndex
 * @return {string} - selected submissionUUID (null if none)
 */
export const selectedSubmissionUUID = (selection, activeIndex) => (
  (activeIndex === null || activeIndex === undefined) ? null : (selection[activeIndex] ?? null)
);

/** @return {bool} - is there a submission after the active one in the selection? */
export const hasNext = (selection, activeIndex) => activeIndex < selection.length - 1;

/** @return {bool} - is there a submission before the active one in the selection? */
export const hasPrev = (activeIndex) => activeIndex > 0;

/** @return {number} - selected submission list length */
export const selectionLength = (selection) => selection.length;

/**
 * @param {object} gradingData - drafts keyed by submissionUUID
 * @return {bool} - does the session have any active grading progress?
 */
export const hasGradingProgress = (gradingData) => Object.keys(gradingData).length > 0;

/*************************************************
 * Selected submission
 *************************************************/

/**
 * Returns the "grading" status, a combination of the grade and lock statuses.
 * @return {string} grading status
 */
export const gradingStatusTransform = ({ gradeStatus, lockStatus }) => (
  lockStatus === lockStatuses.unlocked ? gradeStatus : lockStatus
);

/** @return {bool} - is the grading status "in progress"? */
export const isGrading = (gradingStatus) => gradingStatus === lockStatuses.inProgress;

/**
 * Returns the static data for a submission list entry (everything but grade and gradeStatus).
 * @param {object} submission - entry from the initialize submissions list
 * @return {object} - { submissionUUID, username, teamName, dateSubmitted, ... }
 */
export const staticData = (submission) => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { grade, gradeStatus, ...rest } = submission;
  return rest;
};

/** @return {string} - username if the ORA is individual, else team name */
export const userDisplay = ({ isIndividual, username, teamName }) => (
  isIndividual ? username : teamName
);

/**
 * @param {object} gradeData - remote grade data
 * @return {object} - score object, or {} if none
 */
export const score = (gradeData) => ((gradeData && gradeData.score) ? gradeData.score : {});

/**
 * Returns the list of criterion grade data: the local draft while grading, else the remote
 * grade data.
 * @return {obj[]}
 */
export const criteriaGradeData = ({ isGrading: grading, gradeData, gradingData }) => {
  const entry = grading ? gradingData : gradeData;
  return entry ? entry.criteria : [];
};

/**
 * Returns the rubric-level feedback: the local draft while grading, else the remote grade data.
 * @return {string}
 */
export const overallFeedback = ({ isGrading: grading, gradeData, gradingData }) => {
  const entry = grading ? gradingData : gradeData;
  return entry?.overallFeedback || '';
};

/**
 * @param {obj[]} criteria - output of criteriaGradeData
 * @param {number} orderNum - criterion index
 * @return {object} - grade data for the criterion
 */
export const criterionGradeData = (criteria, orderNum) => (criteria ? criteria[orderNum] : {});

/** @return {string} - selected option for the criterion */
export const criterionSelectedOption = (criteria, orderNum) => (
  criterionGradeData(criteria, orderNum)?.selectedOption || ''
);

/** @return {string} - feedback for the criterion */
export const criterionFeedback = (criteria, orderNum) => (
  criterionGradeData(criteria, orderNum)?.feedback || ''
);
