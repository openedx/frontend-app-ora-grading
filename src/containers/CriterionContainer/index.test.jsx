import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { gradeStatuses, lockStatuses } from 'data/services/lms/constants';
import { renderWithProviders } from 'test/renderWithProviders';

import CriterionContainerDefault, { CriterionContainer } from '.';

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
const rubricConfig = {
  feedback: 'optional',
  feedbackPrompt: 'Overall prompt',
  criteria: [
    {
      orderNum: 0, name: 'other', feedback: 'optional', options: [],
    },
    {
      orderNum: 1,
      name: 'random name',
      prompt: 'prompt',
      feedback: 'optional',
      options: [
        {
          explanation: 'explanation', label: 'this label', name: 'option name', points: 2,
        },
        {
          explanation: 'explanation 2', label: 'this label 2', name: 'option name 2', points: 1,
        },
      ],
    },
  ],
};
const initializeData = {
  isEnabled: true,
  courseMetadata: { courseId: 'course-id' },
  oraMetadata: {
    name: 'ora', type: 'individual', prompts: [], rubricConfig,
  },
  submissions: { [submissionUUID]: { submissionUUID, username: 'user' } },
};
const draft = {
  overallFeedback: '',
  criteria: [
    {
      name: 'other', orderNum: 0, feedback: '', selectedOption: '',
    },
    {
      name: 'random name', orderNum: 1, feedback: 'draft feedback', selectedOption: 'option name',
    },
  ],
};
const submissions = {
  grading: { lockStatus: lockStatuses.inProgress, gradeStatus: gradeStatuses.ungraded },
  ungraded: { lockStatus: lockStatuses.unlocked, gradeStatus: gradeStatuses.ungraded },
  graded: {
    lockStatus: lockStatuses.unlocked,
    gradeStatus: gradeStatuses.graded,
    gradeData: {
      overallFeedback: '',
      criteria: [{}, { selectedOption: 'option name 2', feedback: 'saved feedback' }],
    },
  },
};

const renderContainer = (status, isGrading) => renderWithProviders(
  <CriterionContainer orderNum={1} isGrading={isGrading} />,
  {
    initializeData,
    submissions: { [submissionUUID]: submissions[status] },
    gradingState: {
      selection: [submissionUUID],
      activeIndex: 0,
      showReview: true,
      gradingData: isGrading ? { [submissionUUID]: draft } : {},
    },
  },
);

describe('Criterion Container', () => {
  it('exports the same component as named and default', () => {
    expect(CriterionContainerDefault).toBe(CriterionContainer);
  });

  it('displays the criterion prompt', () => {
    renderContainer('grading', true);
    expect(screen.getByText('prompt')).toBeInTheDocument();
  });

  it('displays all option labels and explanations in the info popover', async () => {
    const user = userEvent.setup();
    renderContainer('grading', true);
    await user.click(screen.getByTestId('esg-help-icon'));
    const options = screen.getAllByTestId('help-popover-option');
    expect(options).toHaveLength(2);
    expect(options[0]).toHaveTextContent('this label');
    expect(options[0]).toHaveTextContent('explanation');
    expect(options[1]).toHaveTextContent('this label 2');
    expect(options[1]).toHaveTextContent('explanation 2');
  });

  it('renders the radio criterion when ungraded and grading', () => {
    renderContainer('grading', true);
    expect(screen.getAllByRole('radio')).toHaveLength(2);
    expect(screen.getByRole('radio', { name: 'this label' })).toBeChecked();
    expect(screen.queryByTestId('criteria-option')).not.toBeInTheDocument();
  });

  it('renders the review criterion when ungraded and not grading', () => {
    renderContainer('ungraded', false);
    expect(screen.getAllByTestId('criteria-option')).toHaveLength(2);
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });

  it('renders the read-only radio criterion when graded and not grading', () => {
    renderContainer('graded', false);
    expect(screen.queryByTestId('criteria-option')).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'this label 2' })).toBeChecked();
    screen.getAllByRole('radio').forEach((radio) => expect(radio).toBeDisabled());
  });

  it('renders the criterion feedback', () => {
    renderContainer('grading', true);
    expect(screen.getByTestId('criterion-feedback-input')).toHaveValue('draft feedback');
  });
});
