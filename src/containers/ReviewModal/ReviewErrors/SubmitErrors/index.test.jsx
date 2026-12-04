import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import api from '@src/data/services/lms/api';
import { useGrading } from '@src/data/hooks';
import { gradeStatuses, lockStatuses } from '@src/data/services/lms/constants';
import { renderWithProviders } from '@src/test/renderWithProviders';

import { SubmitErrors } from '.';

jest.mock('@src/data/services/lms/api', () => ({
  initializeApp: jest.fn(),
  fetchSubmission: jest.fn(),
  lockSubmission: jest.fn(),
  unlockSubmission: jest.fn(),
  batchUnlockSubmissions: jest.fn(),
  updateGrade: jest.fn(),
  fetchSubmissionFiles: jest.fn(),
}));

const httpError = (status, data = {}) => Object.assign(new Error(), { response: { status, data } });
const badRequestHeading = 'Grade not submitted';
const badRequestContent = "We're sorry, something went wrong when we tried to submit this grade. Please try again.";
const conflictHeading = 'Error submitting grade';

const Submit = () => {
  const { submitGrade } = useGrading();
  return <button type="button" onClick={submitGrade}>submit</button>;
};

const renderAndSubmit = async () => {
  const user = userEvent.setup();
  const { container } = renderWithProviders(<><Submit /><SubmitErrors /></>, {
    initializeData: {
      submissions: {},
      oraMetadata: { name: 'ora', rubricConfig: { feedback: 'optional', criteria: [] } },
    },
    gradingState: { selection: ['u1'], activeIndex: 0, showReview: true },
    // In progress: the provider seeds a (valid, empty) draft for it.
    submissions: {
      u1: {
        gradeStatus: gradeStatuses.ungraded,
        lockStatus: lockStatuses.inProgress,
        gradeData: null,
        response: { text: 'response', files: [] },
      },
    },
  });
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  await user.click(screen.getByText('submit'));
  await waitFor(() => expect(api.updateGrade).toHaveBeenCalledTimes(1));
  return { user, container };
};

describe('SubmitErrors component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('does not render when the grade is submitted', async () => {
    api.updateGrade.mockResolvedValue({
      gradeData: {}, gradeStatus: gradeStatuses.graded, lockStatus: lockStatuses.unlocked,
    });
    await renderAndSubmit();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('does not render on an error with no status', async () => {
    api.updateGrade.mockRejectedValue(new Error('Network Error'));
    await renderAndSubmit();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  describe('on a 400', () => {
    beforeEach(() => {
      api.updateGrade.mockRejectedValue(httpError(400));
    });
    it('renders the error with resubmit and dismiss actions', async () => {
      await renderAndSubmit();
      await waitFor(() => expect(screen.getByText(badRequestHeading)).toBeInTheDocument());
      expect(screen.getByText(badRequestContent)).toBeInTheDocument();
      expect(screen.getByText('Resubmit grate')).toBeInTheDocument();
      expect(screen.getByText('Dismiss')).toBeInTheDocument();
    });
    it('resubmit submits the grade again', async () => {
      const { user } = await renderAndSubmit();
      await waitFor(() => expect(screen.getByText(badRequestHeading)).toBeInTheDocument());
      api.updateGrade.mockResolvedValue({
        gradeData: {}, gradeStatus: gradeStatuses.graded, lockStatus: lockStatuses.unlocked,
      });
      await user.click(screen.getByText('Resubmit grate'));
      await waitFor(() => expect(screen.queryByText(badRequestHeading)).not.toBeInTheDocument());
      expect(api.updateGrade).toHaveBeenCalledTimes(2);
    });
    it('dismiss resets the request', async () => {
      const { user } = await renderAndSubmit();
      await waitFor(() => expect(screen.getByText(badRequestHeading)).toBeInTheDocument());
      await user.click(screen.getByText('Dismiss'));
      await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
      expect(api.updateGrade).toHaveBeenCalledTimes(1);
    });
  });

  describe('on a 409', () => {
    beforeEach(() => {
      api.updateGrade.mockRejectedValue(httpError(409, {
        gradeData: {}, gradeStatus: gradeStatuses.graded, lockStatus: lockStatuses.unlocked,
      }));
    });
    it('renders the conflict error with dismiss but no resubmit', async () => {
      await renderAndSubmit();
      await waitFor(() => expect(screen.getByText(conflictHeading)).toBeInTheDocument());
      expect(screen.getByText(
        'It looks like someone else got here first! Your grade submission has been rejected',
      )).toBeInTheDocument();
      expect(screen.queryByText('Resubmit grate')).not.toBeInTheDocument();
      expect(screen.getByText('Dismiss')).toBeInTheDocument();
    });
    it('dismiss resets the request', async () => {
      const { user } = await renderAndSubmit();
      await waitFor(() => expect(screen.getByText(conflictHeading)).toBeInTheDocument());
      await user.click(screen.getByText('Dismiss'));
      await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    });
  });

  it('renders the bad request error (with resubmit) on an unhandled status', async () => {
    api.updateGrade.mockRejectedValue(httpError(500));
    await renderAndSubmit();
    await waitFor(() => expect(screen.getByText(badRequestHeading)).toBeInTheDocument());
    expect(screen.getByText('Resubmit grate')).toBeInTheDocument();
  });
});
