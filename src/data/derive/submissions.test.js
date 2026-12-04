import { lockStatuses } from '@src/data/services/lms/constants';

import { isEmptySubmissionData, listData } from './submissions';

describe('submissions derivations', () => {
  describe('listData', () => {
    const submissions = [
      {
        gradeStatus: 'gradeStatus1',
        lockStatus: lockStatuses.locked,
        otherValues: 'some stuff 1',
        submissionDate: 3,
      },
      {
        gradeStatus: 'gradeStatus2',
        lockStatus: lockStatuses.unlocked,
        otherValues: 'some stuff2',
        submissionDate: 1,
      },
      {
        gradeStatus: 'gradeStatus1',
        lockStatus: lockStatuses.locked,
        otherValues: 'some stuff 3',
        submissionDate: 2,
      },
    ];
    const allSubmissions = {
      'test-submission-1': submissions[0],
      'test-submission-2': submissions[1],
      'test-submission-3': submissions[2],
    };
    const output = listData(allSubmissions);
    test('is ordered by submissionDate and includes only gradingStatus, submissionDate, and otherValues', () => {
      expect(output[0].otherValues).toEqual(submissions[1].otherValues);
      expect(output[1].otherValues).toEqual(submissions[2].otherValues);
      expect(output[2].otherValues).toEqual(submissions[0].otherValues);
      output.forEach(sub => {
        expect(Object.keys(sub)).toEqual(['gradingStatus', 'otherValues', 'submissionDate']);
      });
    });
    test('returns gradingStatus as gradeStatus iff unlocked, else lockStatus', () => {
      expect(output[0].gradingStatus).toEqual(submissions[1].gradeStatus);
      expect(output[1].gradingStatus).toEqual(submissions[2].lockStatus);
      expect(output[2].gradingStatus).toEqual(submissions[0].lockStatus);
    });
  });

  describe('isEmptySubmissionData', () => {
    it('returns true on empty submission list', () => {
      expect(isEmptySubmissionData([])).toEqual(true);
    });
    it('returns false if submission list is not empty', () => {
      expect(isEmptySubmissionData(['some submission'])).toEqual(false);
    });
  });
});
