import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import api from '@src/data/services/lms/api';
import { gradeStatuses, lockStatuses } from '@src/data/services/lms/constants';
import { renderWithProviders } from '@src/test/renderWithProviders';

import { ReviewActions } from '.';

jest.mock('@src/data/services/lms/api', () => ({
  initializeApp: jest.fn(),
  fetchSubmission: jest.fn(),
  lockSubmission: jest.fn(),
  unlockSubmission: jest.fn(),
  batchUnlockSubmissions: jest.fn(),
  updateGrade: jest.fn(),
  fetchSubmissionFiles: jest.fn(),
}));

jest.mock('./components/StartGradingButton', () => {
  const MockStartGradingButton = () => null;
  return MockStartGradingButton;
});
jest.mock('./components/SubmissionNavigation', () => {
  const MockSubmissionNavigation = () => null;
  return MockSubmissionNavigation;
});

const initializeData = (type = 'individual') => ({
  courseMetadata: { courseId: 'course-id' },
  oraMetadata: {
    name: 'ora', type, prompts: [], rubricConfig: { feedback: 'optional', criteria: [] },
  },
  submissions: {
    u1: {
      submissionUUID: 'u1',
      username: 'test-userDisplay',
      teamName: 'test-team',
      dateSubmitted: '1',
      gradeStatus: gradeStatuses.graded,
      lockStatus: lockStatuses.unlocked,
    },
  },
});
const submission = (overrides = {}) => ({
  gradeStatus: gradeStatuses.graded,
  lockStatus: lockStatuses.unlocked,
  gradeData: { score: { pointsEarned: 3, pointsPossible: 10 } },
  response: { text: 'response', files: [] },
  ...overrides,
});
const openState = { selection: ['u1'], activeIndex: 0, showReview: true };
const render = ({ type, ...options } = {}) => renderWithProviders(<ReviewActions />, {
  initializeData: initializeData(type),
  gradingState: openState,
  ...options,
});

describe('ReviewActions component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.fetchSubmission.mockResolvedValue(submission());
  });

  it('displays the username for an individual ORA', () => {
    render();
    expect(screen.getByText('test-userDisplay')).toBeInTheDocument();
  });

  it('displays the team name for a team ORA', () => {
    render({ type: 'team' });
    expect(screen.getByText('test-team')).toBeInTheDocument();
  });

  it('does not show the rubric button until the submission is loaded', async () => {
    api.fetchSubmission.mockReturnValue(new Promise(() => {}));
    render();
    await waitFor(() => expect(api.fetchSubmission).toHaveBeenCalled());
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('shows the rubric button when loaded, and toggles the rubric', async () => {
    const user = userEvent.setup();
    render();
    const button = await screen.findByRole('button', { name: 'Show Rubric' });
    await user.click(button);
    expect(screen.getByRole('button', { name: 'Hide Rubric' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Hide Rubric' }));
    expect(screen.getByRole('button', { name: 'Show Rubric' })).toBeInTheDocument();
  });

  it('displays the grading status and the score once loaded', async () => {
    render();
    expect(await screen.findByText('Score: 3/10')).toBeInTheDocument();
    expect(screen.getByText('Grading Completed')).toBeInTheDocument();
  });

  it('does not display points when pointsPossible is not provided', async () => {
    api.fetchSubmission.mockResolvedValue(submission({ gradeData: null }));
    render();
    await screen.findByRole('button', { name: 'Show Rubric' });
    expect(screen.queryByText(/Score:/)).toBeNull();
  });
});
