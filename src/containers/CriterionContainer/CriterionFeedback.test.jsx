import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { useGrading } from '@src/data/hooks';
import {
  feedbackRequirement,
  gradeStatuses,
  lockStatuses,
} from '@src/data/services/lms/constants';
import { renderWithProviders } from '@src/test/renderWithProviders';

import CriterionFeedbackDefault, { CriterionFeedback } from './CriterionFeedback';

jest.mock('@src/data/services/lms/api', () => ({
  initializeApp: jest.fn(),
  fetchSubmission: jest.fn(),
  lockSubmission: jest.fn(),
  unlockSubmission: jest.fn(),
  batchUnlockSubmissions: jest.fn(),
  updateGrade: jest.fn(),
  fetchSubmissionFiles: jest.fn(),
}));

const submissionUUID = 'submission-uuid';
const makeInitializeData = (feedback) => ({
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
          orderNum: 1, name: 'c1', feedback, options: [{ name: 'a', label: 'A', points: 1 }],
        },
      ],
    },
  },
  submissions: { [submissionUUID]: { submissionUUID, username: 'user' } },
});
const draft = (feedback) => ({
  overallFeedback: '',
  criteria: [
    {
      name: 'other', orderNum: 0, feedback: '', selectedOption: '',
    },
    {
      name: 'c1', orderNum: 1, feedback, selectedOption: 'a',
    },
  ],
});
const inProgress = { lockStatus: lockStatuses.inProgress, gradeStatus: gradeStatuses.ungraded };
const graded = {
  lockStatus: lockStatuses.unlocked,
  gradeStatus: gradeStatuses.graded,
  gradeData: { criteria: [{}, { selectedOption: 'a', feedback: 'saved value' }] },
};

const SubmitGrade = () => {
  const { submitGrade } = useGrading();
  return <button type="button" onClick={submitGrade}>submit</button>;
};

const renderFeedback = ({
  config = feedbackRequirement.optional,
  isGrading = true,
  value = 'criterion value',
} = {}) => renderWithProviders(
  <>
    <CriterionFeedback orderNum={1} isGrading={isGrading} />
    <SubmitGrade />
  </>,
  {
    initializeData: makeInitializeData(config),
    submissions: { [submissionUUID]: isGrading ? inProgress : graded },
    gradingState: {
      selection: [submissionUUID],
      activeIndex: 0,
      showReview: true,
      gradingData: isGrading ? { [submissionUUID]: draft(value) } : {},
    },
  },
);

describe('Criterion Feedback', () => {
  it('exports the same component as named and default', () => {
    expect(CriterionFeedbackDefault).toBe(CriterionFeedback);
  });

  describe('render', () => {
    it('shows a non-disabled input with the draft value when grading', () => {
      renderFeedback();
      const input = screen.getByTestId('criterion-feedback-input');
      expect(input).not.toBeDisabled();
      expect(input).toHaveValue('criterion value');
    });

    it('shows a disabled input with the saved value when not grading', () => {
      renderFeedback({ isGrading: false });
      const input = screen.getByTestId('criterion-feedback-input');
      expect(input).toBeDisabled();
      expect(input).toHaveValue('saved value');
    });

    it('labels optional feedback as optional, editable while grading', () => {
      renderFeedback();
      expect(screen.getByText('Add comments (Optional)')).toBeInTheDocument();
    });

    it('labels read-only feedback when not grading', () => {
      renderFeedback({ isGrading: false });
      expect(screen.getByText('Comments (Optional)')).toBeInTheDocument();
    });

    it('does not label required feedback as optional', () => {
      renderFeedback({ config: feedbackRequirement.required });
      expect(screen.getByText('Add comments')).toBeInTheDocument();
      expect(screen.queryByText(/Optional/)).not.toBeInTheDocument();
    });

    it('does not render anything when config is set to disabled', () => {
      renderFeedback({ config: feedbackRequirement.disabled });
      expect(screen.queryByTestId('criterion-feedback-input')).not.toBeInTheDocument();
    });
  });

  describe('validation', () => {
    it('displays an error message when required feedback is missing on submit', async () => {
      const user = userEvent.setup();
      renderFeedback({ config: feedbackRequirement.required, value: '' });
      expect(screen.queryByTestId('criterion-feedback-error-msg')).not.toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'submit' }));
      expect(screen.getByTestId('criterion-feedback-error-msg')).toHaveTextContent('The feedback is required');
    });

    it('does not display an error message when the feedback is valid', async () => {
      const user = userEvent.setup();
      renderFeedback({ config: feedbackRequirement.required });
      await user.click(screen.getByRole('button', { name: 'submit' }));
      expect(screen.queryByTestId('criterion-feedback-error-msg')).not.toBeInTheDocument();
    });
  });

  describe('behavior', () => {
    it('updates the draft as the grader types', async () => {
      const user = userEvent.setup();
      renderFeedback();
      const input = screen.getByTestId('criterion-feedback-input');
      await user.clear(input);
      expect(input).toHaveValue('');
      await user.type(input, 'new feedback');
      expect(input).toHaveValue('new feedback');
    });
  });
});
