import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import api from '@src/data/services/lms/api';
import { useGrading } from '@src/data/hooks';
import { gradeStatuses, lockStatuses } from '@src/data/services/lms/constants';
import { renderWithProviders, testLocationId } from '@src/test/renderWithProviders';

import { SubmissionNavigation } from './SubmissionNavigation';

jest.mock('@src/data/services/lms/api', () => ({
  initializeApp: jest.fn(),
  fetchSubmission: jest.fn(),
  lockSubmission: jest.fn(),
  unlockSubmission: jest.fn(),
  batchUnlockSubmissions: jest.fn(),
  updateGrade: jest.fn(),
  fetchSubmissionFiles: jest.fn(),
}));

const submission = {
  gradeStatus: gradeStatuses.ungraded,
  lockStatus: lockStatuses.unlocked,
  gradeData: null,
  response: { text: 'response', files: [] },
};
const deferred = () => {
  let resolve;
  const promise = new Promise((res) => {
    resolve = res;
  });
  return { promise, resolve };
};
const selection = ['u1', 'u2', 'u3', 'u4', 'u5'];

const Lock = () => {
  const { startGrading } = useGrading();
  return <button type="button" onClick={startGrading}>lock</button>;
};

const render = (activeIndex = 2, ui = <SubmissionNavigation />) => renderWithProviders(ui, {
  initializeData: { submissions: {}, oraMetadata: { name: 'ora', rubricConfig: { feedback: 'optional', criteria: [] } } },
  gradingState: { selection, activeIndex, showReview: true },
});
const prevButton = () => screen.getByRole('button', { name: /load previous submission/i });
const nextButton = () => screen.getByRole('button', { name: /load next submission/i });
const waitForIdle = () => waitFor(() => expect(nextButton()).toBeEnabled());

describe('SubmissionNavigation component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.fetchSubmission.mockResolvedValue(submission);
  });

  it('renders navigation with current position and total submissions', () => {
    render(4);
    expect(screen.getByText('5 of 5')).toBeInTheDocument();
  });

  it('shows correct position when at first submission', () => {
    render(0);
    expect(screen.getByText('1 of 5')).toBeInTheDocument();
  });

  it('enables both buttons in the middle of the selection, once nothing is pending', async () => {
    render(2);
    await waitForIdle();
    expect(prevButton()).toBeEnabled();
  });

  it('disables previous button when no previous submission exists', async () => {
    render(0);
    await waitForIdle();
    expect(prevButton()).toBeDisabled();
  });

  it('disables next button when no next submission exists', async () => {
    render(4);
    await waitFor(() => expect(prevButton()).toBeEnabled());
    expect(nextButton()).toBeDisabled();
  });

  it('disables both buttons while the submission is fetching', async () => {
    const fetch = deferred();
    api.fetchSubmission.mockReturnValue(fetch.promise);
    render(2);
    await waitFor(() => expect(api.fetchSubmission).toHaveBeenCalled());
    expect(prevButton()).toBeDisabled();
    expect(nextButton()).toBeDisabled();
    fetch.resolve(submission);
    await waitForIdle();
    expect(prevButton()).toBeEnabled();
  });

  it('disables both buttons while a mutation is pending', async () => {
    const lock = deferred();
    api.lockSubmission.mockReturnValue(lock.promise);
    const user = userEvent.setup();
    render(2, <><Lock /><SubmissionNavigation /></>);
    await waitForIdle();
    await user.click(screen.getByText('lock'));
    await waitFor(() => expect(nextButton()).toBeDisabled());
    expect(prevButton()).toBeDisabled();
    lock.resolve({ lockStatus: lockStatuses.inProgress });
    await waitForIdle();
    expect(prevButton()).toBeEnabled();
  });

  it('loads the previous submission when previous button is clicked', async () => {
    const user = userEvent.setup();
    render(2);
    await waitForIdle();
    await user.click(prevButton());
    expect(screen.getByText('2 of 5')).toBeInTheDocument();
    await waitFor(() => expect(api.fetchSubmission).toHaveBeenLastCalledWith(testLocationId, 'u2'));
  });

  it('loads the next submission when next button is clicked', async () => {
    const user = userEvent.setup();
    render(2);
    await waitForIdle();
    await user.click(nextButton());
    expect(screen.getByText('4 of 5')).toBeInTheDocument();
    await waitFor(() => expect(api.fetchSubmission).toHaveBeenLastCalledWith(testLocationId, 'u4'));
  });
});
