import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import api from '@src/data/services/lms/api';
import { useGrading, useRequests } from '@src/data/hooks';
import { gradeStatuses, lockStatuses } from '@src/data/services/lms/constants';
import { renderWithProviders, testLocationId } from '@src/test/renderWithProviders';

import { LockErrors } from './LockErrors';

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
const httpError = (status, data = {}) => Object.assign(new Error(), { response: { status, data } });
const badRequest = 'Invalid request. Please check your input.';
const contested = 'The lock owned by another user';

const Controls = () => {
  const { startGrading, next } = useGrading();
  const { isLoaded } = useRequests().fetchSubmission;
  return (
    <>
      <button type="button" disabled={!isLoaded} onClick={startGrading}>start</button>
      <button type="button" onClick={next}>next</button>
    </>
  );
};

const renderAndLock = async () => {
  const user = userEvent.setup();
  renderWithProviders(<><Controls /><LockErrors /></>, {
    initializeData: {
      submissions: {},
      oraMetadata: { name: 'ora', rubricConfig: { feedback: 'optional', criteria: [] } },
    },
    gradingState: { selection: ['u1', 'u2'], activeIndex: 0, showReview: true },
  });
  await waitFor(() => expect(screen.getByText('start')).toBeEnabled());
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  await user.click(screen.getByText('start'));
  return user;
};

describe('LockErrors component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.fetchSubmission.mockResolvedValue(submission);
  });

  it('renders nothing when the lock succeeds', async () => {
    api.lockSubmission.mockResolvedValue({ lockStatus: lockStatuses.inProgress });
    await renderAndLock();
    await waitFor(() => expect(api.lockSubmission).toHaveBeenCalled());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('renders the contested error right after a 409, with exactly one lock request', async () => {
    api.lockSubmission.mockRejectedValue(httpError(409, { lockStatus: lockStatuses.locked }));
    await renderAndLock();
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
    expect(screen.getAllByText(contested)).toHaveLength(2);
    expect(api.lockSubmission).toHaveBeenCalledTimes(1);
    expect(api.lockSubmission).toHaveBeenCalledWith(testLocationId, 'u1');
  });

  it('renders the bad request error on a 400', async () => {
    api.lockSubmission.mockRejectedValue(httpError(400));
    await renderAndLock();
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
    expect(screen.getAllByText(badRequest)).toHaveLength(2);
  });

  it('renders the contested error on a 409 with no body', async () => {
    api.lockSubmission.mockRejectedValue(httpError(409));
    await renderAndLock();
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
    expect(screen.getAllByText(contested)).toHaveLength(2);
  });

  it('renders the bad request error by default when there is no error status', async () => {
    api.lockSubmission.mockRejectedValue(new Error('Network Error'));
    await renderAndLock();
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
    expect(screen.getAllByText(badRequest)).toHaveLength(2);
  });

  it('stays visible while stepping to the next submission', async () => {
    api.lockSubmission.mockRejectedValue(httpError(409, { lockStatus: lockStatuses.locked }));
    const user = await renderAndLock();
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
    await user.click(screen.getByText('next'));
    await waitFor(() => expect(api.fetchSubmission).toHaveBeenCalledWith(testLocationId, 'u2'));
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });
});
