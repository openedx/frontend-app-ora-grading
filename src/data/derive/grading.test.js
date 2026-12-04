import { lockStatuses } from '@src/data/services/lms/constants';

import * as grading from './grading';

const testValue = 'some test data';

describe('grading derivations', () => {
  describe('selection and navigation', () => {
    const selection = ['uuid0', 'uuid1', 'uuid2'];
    test('selectedSubmissionUUID returns the uuid at the active index, or null', () => {
      expect(grading.selectedSubmissionUUID(selection, 1)).toEqual('uuid1');
      expect(grading.selectedSubmissionUUID(selection, null)).toEqual(null);
      expect(grading.selectedSubmissionUUID([], 0)).toEqual(null);
    });
    test('hasNext', () => {
      expect(grading.hasNext(selection, 0)).toEqual(true);
      expect(grading.hasNext(selection, 1)).toEqual(true);
      expect(grading.hasNext(selection, 2)).toEqual(false);
    });
    test('hasPrev', () => {
      expect(grading.hasPrev(0)).toEqual(false);
      expect(grading.hasPrev(1)).toEqual(true);
    });
    test('selectionLength', () => {
      expect(grading.selectionLength(selection)).toEqual(3);
    });
    test('hasGradingProgress', () => {
      expect(grading.hasGradingProgress({})).toEqual(false);
      expect(grading.hasGradingProgress({ some: {} })).toEqual(true);
    });
  });

  describe('gradingStatusTransform', () => {
    it('returns gradeStatus if unlocked', () => {
      expect(grading.gradingStatusTransform({
        gradeStatus: testValue,
        lockStatus: lockStatuses.unlocked,
      })).toEqual(testValue);
    });
    it('returns lockStatus otherwise', () => {
      expect(grading.gradingStatusTransform({
        gradeStatus: testValue,
        lockStatus: lockStatuses.inProgress,
      })).toEqual(lockStatuses.inProgress);
    });
  });

  describe('isGrading', () => {
    it('returns true iff grading is in progress', () => {
      expect(grading.isGrading(lockStatuses.locked)).toEqual(false);
      expect(grading.isGrading(lockStatuses.unlocked)).toEqual(false);
      expect(grading.isGrading(lockStatuses.inProgress)).toEqual(true);
    });
  });

  test('staticData returns everything but grade and gradeStatus', () => {
    const staticData = { static1: 'some static data', static2: 'other static data' };
    expect(grading.staticData({ grade: 'grade', gradeStatus: 'status', ...staticData }))
      .toEqual(staticData);
  });

  describe('userDisplay', () => {
    const username = 'USERname';
    const teamName = 'teamNAME';
    it('returns the username if is an individual ora', () => {
      expect(grading.userDisplay({ isIndividual: true, username, teamName })).toEqual(username);
    });
    it('returns the team name if is not an individual ora', () => {
      expect(grading.userDisplay({ isIndividual: false, username, teamName })).toEqual(teamName);
    });
  });

  describe('score', () => {
    it('returns the score of the grade data', () => {
      expect(grading.score({ score: testValue })).toEqual(testValue);
    });
    it('returns an empty object if there is no score', () => {
      expect(grading.score({ score: {} })).toEqual({});
      expect(grading.score({ score: null })).toEqual({});
      expect(grading.score(null)).toEqual({});
    });
  });

  describe('criteriaGradeData', () => {
    const gradingData = { criteria: 'criteria1' };
    const gradeData = { criteria: 'criteria2' };
    it('returns local criteria while grading, defaulting to []', () => {
      expect(grading.criteriaGradeData({ isGrading: true, gradeData, gradingData }))
        .toEqual(gradingData.criteria);
      expect(grading.criteriaGradeData({ isGrading: true, gradeData, gradingData: null }))
        .toEqual([]);
    });
    it('returns remote criteria while not grading, defaulting to []', () => {
      expect(grading.criteriaGradeData({ isGrading: false, gradeData, gradingData }))
        .toEqual(gradeData.criteria);
      expect(grading.criteriaGradeData({ isGrading: false, gradeData: null, gradingData }))
        .toEqual([]);
    });
  });

  describe('overallFeedback', () => {
    const gradingData = { overallFeedback: 'localVALUE' };
    const gradeData = { overallFeedback: 'remoteVALUE' };
    it('returns local overallFeedback while grading, defaulting to empty string', () => {
      expect(grading.overallFeedback({ isGrading: true, gradeData, gradingData }))
        .toEqual('localVALUE');
      expect(grading.overallFeedback({ isGrading: true, gradeData, gradingData: null }))
        .toEqual('');
    });
    it('returns remote overallFeedback while not grading, defaulting to empty string', () => {
      expect(grading.overallFeedback({ isGrading: false, gradeData, gradingData }))
        .toEqual('remoteVALUE');
      expect(grading.overallFeedback({ isGrading: false, gradeData: null, gradingData }))
        .toEqual('');
    });
  });

  describe('criterion grade data', () => {
    const criteria = [
      { selectedOption: 'good', feedback: 'nice' },
      {},
    ];
    test('criterionGradeData returns the entry by orderNum, or {} without criteria', () => {
      expect(grading.criterionGradeData(criteria, 0)).toEqual(criteria[0]);
      expect(grading.criterionGradeData(null, 0)).toEqual({});
    });
    test('criterionSelectedOption defaults to empty string', () => {
      expect(grading.criterionSelectedOption(criteria, 0)).toEqual('good');
      expect(grading.criterionSelectedOption(criteria, 1)).toEqual('');
      expect(grading.criterionSelectedOption([], 3)).toEqual('');
    });
    test('criterionFeedback defaults to empty string', () => {
      expect(grading.criterionFeedback(criteria, 0)).toEqual('nice');
      expect(grading.criterionFeedback(criteria, 1)).toEqual('');
      expect(grading.criterionFeedback([], 3)).toEqual('');
    });
  });
});
