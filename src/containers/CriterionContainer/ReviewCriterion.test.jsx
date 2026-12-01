import { screen } from '@testing-library/react';

import { gradeStatuses, lockStatuses } from 'data/services/lms/constants';
import { renderWithProviders } from 'test/renderWithProviders';

import ReviewCriterionDefault, { ReviewCriterion } from './ReviewCriterion';

jest.mock('data/services/lms/api', () => ({
  initializeApp: jest.fn(),
  fetchSubmission: jest.fn(),
  lockSubmission: jest.fn(),
  unlockSubmission: jest.fn(),
  batchUnlockSubmissions: jest.fn(),
  updateGrade: jest.fn(),
  fetchSubmissionFiles: jest.fn(),
}));

const submissionUUID = 'submission-uuid';
const options = [
  {
    explanation: 'explanation', label: 'this label', name: 'option name', points: 1,
  },
  {
    explanation: 'explanation 2', label: 'this label 2', name: 'option name 2', points: 2,
  },
];
const initializeData = {
  isEnabled: true,
  courseMetadata: { courseId: 'course-id' },
  oraMetadata: {
    name: 'ora',
    type: 'individual',
    prompts: [],
    rubricConfig: {
      feedback: 'optional',
      feedbackPrompt: 'Overall prompt',
      criteria: [
        {
          orderNum: 0, name: 'other', feedback: 'optional', options: [],
        },
        {
          orderNum: 1, name: 'random name', prompt: 'prompt', feedback: 'optional', options,
        },
      ],
    },
  },
  submissions: { [submissionUUID]: { submissionUUID, username: 'user' } },
};

describe('Review Criterion Container', () => {
  it('exports the same component as named and default', () => {
    expect(ReviewCriterionDefault).toBe(ReviewCriterion);
  });

  it('renders all criterion options with correct labels and points', () => {
    renderWithProviders(<ReviewCriterion orderNum={1} />, {
      initializeData,
      submissions: {
        [submissionUUID]: {
          lockStatus: lockStatuses.unlocked,
          gradeStatus: gradeStatuses.ungraded,
        },
      },
      gradingState: { selection: [submissionUUID], activeIndex: 0, showReview: true },
    });

    const optionElements = screen.getAllByTestId('criteria-option');
    expect(optionElements).toHaveLength(options.length);
    options.forEach((option, index) => {
      const optionElement = optionElements[index];
      const labelElement = optionElement.querySelector('[data-testid="option-label"]');
      const pointsElement = optionElement.querySelector('[data-testid="option-points"]');
      expect(labelElement.textContent).toEqual(option.label);
      expect(pointsElement.textContent).toEqual(`${option.points} points`);
    });
  });
});
