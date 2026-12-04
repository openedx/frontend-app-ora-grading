import sortBy from 'lodash/sortBy';

import { lockStatuses } from '@src/data/services/lms/constants';

/**
 * Returns the submission list in default order for the table.
 * @param {object} allSubmissions - submissions keyed by submissionUUID
 * @return {obj[]} - list entries, with gradingStatus in place of gradeStatus and lockStatus
 */
export const listData = (allSubmissions) => {
  const submissionList = Object.keys(allSubmissions).map(id => {
    const { gradeStatus, lockStatus, ...rest } = allSubmissions[id];
    const gradingStatus = (lockStatus === lockStatuses.unlocked ? gradeStatus : lockStatus);
    return { gradingStatus, ...rest };
  });
  return sortBy(submissionList, ['submissionDate']);
};

/**
 * @param {obj[]} data - output of listData
 * @return {bool} - is the list empty?
 */
export const isEmptySubmissionData = (data) => data.length === 0;
