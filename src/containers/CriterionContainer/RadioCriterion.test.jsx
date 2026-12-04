import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { useGrading } from '@src/data/hooks';
import { gradeStatuses, lockStatuses } from '@src/data/services/lms/constants';
import { renderWithProviders } from '@src/test/renderWithProviders';

import RadioCriterionDefault, { RadioCriterion } from './RadioCriterion';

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
const options = [
  {
    explanation: 'explanation', label: 'this label', name: 'option name', points: 1,
  },
  {
    explanation: 'explanation 2', label: 'this label 2', name: 'option name 2', points: 2,
  },
];
const rubricConfig = {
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
};
const initializeData = {
  courseMetadata: { courseId: 'course-id' },
  oraMetadata: {
    name: 'ora', type: 'individual', prompts: [], rubricConfig,
  },
  submissions: { [submissionUUID]: { submissionUUID, username: 'user' } },
};
const draft = (selectedOption) => ({
  overallFeedback: '',
  criteria: [
    {
      name: 'other', orderNum: 0, feedback: '', selectedOption: '',
    },
    {
      name: 'random name', orderNum: 1, feedback: '', selectedOption,
    },
  ],
});
const inProgress = { lockStatus: lockStatuses.inProgress, gradeStatus: gradeStatuses.ungraded };
const graded = {
  lockStatus: lockStatuses.unlocked,
  gradeStatus: gradeStatuses.graded,
  gradeData: { criteria: [{}, { selectedOption: 'option name 2' }] },
};

const SubmitGrade = () => {
  const { submitGrade } = useGrading();
  return <button type="button" onClick={submitGrade}>submit</button>;
};

const renderRadio = ({ isGrading = true, selectedOption = 'option name' } = {}) => (
  renderWithProviders(
    <>
      <RadioCriterion orderNum={1} isGrading={isGrading} />
      <SubmitGrade />
    </>,
    {
      initializeData,
      submissions: { [submissionUUID]: isGrading ? inProgress : graded },
      gradingState: {
        selection: [submissionUUID],
        activeIndex: 0,
        showReview: true,
        gradingData: isGrading ? { [submissionUUID]: draft(selectedOption) } : {},
      },
    },
  )
);

const errorMessage = 'Rubric selection is required';

describe('Radio Criterion Container', () => {
  it('exports the same component as named and default', () => {
    expect(RadioCriterionDefault).toBe(RadioCriterion);
  });

  it('renders enabled radio buttons, with points, when grading', () => {
    renderRadio();
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(options.length);
    radios.forEach((radio) => expect(radio).not.toBeDisabled());
    expect(screen.getByText('1 points')).toBeInTheDocument();
    expect(screen.getByText('2 points')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'this label' })).toBeChecked();
  });

  it('renders disabled radio buttons with the saved selection when not grading', () => {
    renderRadio({ isGrading: false });
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(options.length);
    radios.forEach((radio) => expect(radio).toBeDisabled());
    expect(screen.getByRole('radio', { name: 'this label 2' })).toBeChecked();
  });

  it('updates the draft selection when an option is clicked', async () => {
    const user = userEvent.setup();
    renderRadio();
    await user.click(screen.getByRole('radio', { name: 'this label 2' }));
    expect(screen.getByRole('radio', { name: 'this label 2' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'this label' })).not.toBeChecked();
  });

  it('renders an error message when the criterion is invalid', async () => {
    const user = userEvent.setup();
    renderRadio({ selectedOption: '' });
    expect(screen.queryByText(errorMessage)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'submit' }));
    expect(screen.getByText(errorMessage)).toBeInTheDocument();
  });

  it('does not render an error message when the criterion is valid', async () => {
    const user = userEvent.setup();
    renderRadio({ selectedOption: 'option name' });
    await user.click(screen.getByRole('button', { name: 'submit' }));
    expect(screen.queryByText(errorMessage)).not.toBeInTheDocument();
  });
});
