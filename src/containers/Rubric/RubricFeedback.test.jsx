import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { useGrading } from '@src/data/hooks';
import { feedbackRequirement, gradeStatuses, lockStatuses } from '@src/data/services/lms/constants';
import { renderWithProviders } from '@src/test/renderWithProviders';

import RubricFeedbackDefault, { RubricFeedback } from './RubricFeedback';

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
const makeRubricConfig = (feedback) => ({
  feedback,
  feedbackPrompt: 'Overall feedback prompt',
  criteria: [{
    orderNum: 0, name: 'c0', feedback: 'disabled', options: [{ name: 'a', label: 'A', points: 1 }],
  }],
});
const makeInitializeData = (feedback) => ({
  courseMetadata: { courseId: 'course-id' },
  oraMetadata: {
    name: 'ora', type: 'individual', prompts: [], rubricConfig: makeRubricConfig(feedback),
  },
  submissions: { [submissionUUID]: { submissionUUID, username: 'user' } },
});
const inProgress = {
  lockStatus: lockStatuses.inProgress,
  gradeStatus: gradeStatuses.ungraded,
  gradeData: {},
};
const graded = {
  lockStatus: lockStatuses.unlocked,
  gradeStatus: gradeStatuses.graded,
  gradeData: { overallFeedback: 'saved value', criteria: [{ selectedOption: 'a' }] },
};
const draft = (overrides) => ({
  overallFeedback: 'some value',
  criteria: [{ name: 'c0', orderNum: 0, selectedOption: 'a' }],
  ...overrides,
});

const SubmitGrade = () => {
  const { submitGrade } = useGrading();
  return <button type="button" onClick={submitGrade}>submit</button>;
};

const renderFeedback = ({
  feedback = feedbackRequirement.optional,
  submission = inProgress,
  gradingData = draft(),
} = {}) => renderWithProviders(
  <>
    <RubricFeedback />
    <SubmitGrade />
  </>,
  {
    initializeData: makeInitializeData(feedback),
    submissions: { [submissionUUID]: submission },
    gradingState: {
      selection: [submissionUUID],
      activeIndex: 0,
      showReview: true,
      gradingData: gradingData ? { [submissionUUID]: gradingData } : {},
    },
  },
);

const errorMessage = 'The overall feedback is required';

describe('Rubric Feedback component', () => {
  it('exports the same component as named and default', () => {
    expect(RubricFeedbackDefault).toBe(RubricFeedback);
  });

  it('renders the feedback form when config is not disabled', () => {
    renderFeedback();
    expect(screen.getByText('Overall comments')).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  it('renders nothing when config is disabled', () => {
    renderFeedback({ feedback: feedbackRequirement.disabled });
    expect(screen.queryByText('Overall comments')).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('displays the feedback prompt in the info popover', async () => {
    const user = userEvent.setup();
    renderFeedback();
    await user.click(screen.getByTestId('esg-help-icon'));
    expect(screen.getByText('Overall feedback prompt')).toBeInTheDocument();
  });

  describe('while grading', () => {
    it('renders an enabled textarea with the draft value and the editable label', () => {
      renderFeedback();
      const textarea = screen.getByRole('textbox');
      expect(textarea).toHaveValue('some value');
      expect(textarea).not.toBeDisabled();
      expect(screen.getByText('Add comments (Optional)')).toBeInTheDocument();
    });

    it('updates the draft as the grader types', async () => {
      const user = userEvent.setup();
      renderFeedback();
      const textarea = screen.getByRole('textbox');
      await user.clear(textarea);
      expect(textarea).toHaveValue('');
      await user.type(textarea, 'new feedback');
      expect(textarea).toHaveValue('new feedback');
    });
  });

  describe('when not grading', () => {
    it('renders a disabled textarea with the saved value and the read-only label', () => {
      renderFeedback({ submission: graded, gradingData: null });
      const textarea = screen.getByRole('textbox');
      expect(textarea).toHaveValue('saved value');
      expect(textarea).toBeDisabled();
      expect(screen.getByText('Comments (Optional)')).toBeInTheDocument();
    });
  });

  describe('validation', () => {
    it('shows no error message before submitting', () => {
      renderFeedback({
        feedback: feedbackRequirement.required,
        gradingData: draft({ overallFeedback: '' }),
      });
      expect(screen.queryByText(errorMessage)).not.toBeInTheDocument();
    });

    it('shows the error message when required feedback is missing on submit', async () => {
      const user = userEvent.setup();
      renderFeedback({
        feedback: feedbackRequirement.required,
        gradingData: draft({ overallFeedback: '' }),
      });
      await user.click(screen.getByRole('button', { name: 'submit' }));
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    });

    it('shows no error message when the feedback is optional', () => {
      renderFeedback({ gradingData: draft({ overallFeedback: '', showValidation: true }) });
      expect(screen.queryByText(errorMessage)).not.toBeInTheDocument();
    });
  });
});
