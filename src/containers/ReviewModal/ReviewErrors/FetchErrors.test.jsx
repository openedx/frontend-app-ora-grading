import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import api from '@src/data/services/lms/api';
import { gradeStatuses, lockStatuses } from '@src/data/services/lms/constants';
import { renderWithProviders, testLocationId } from '@src/test/renderWithProviders';

import { FetchErrors } from './FetchErrors';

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
const render = () => renderWithProviders(<FetchErrors />, {
  initializeData: { submissions: {}, oraMetadata: { name: 'ora' } },
  gradingState: { selection: ['u1'], activeIndex: 0, showReview: true },
});
const heading = 'Error loading submissions';

describe('FetchErrors component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('does not render when the submission loads', async () => {
    api.fetchSubmission.mockResolvedValue(submission);
    const { container } = render();
    await waitFor(() => expect(api.fetchSubmission).toHaveBeenCalled());
    expect(container.firstChild).toBeNull();
  });

  describe('when the submission fetch fails', () => {
    beforeEach(() => {
      api.fetchSubmission.mockRejectedValueOnce(
        Object.assign(new Error(), { response: { status: 500, data: {} } }),
      );
      api.fetchSubmission.mockResolvedValue(submission);
    });

    it('renders the error message and reload button', async () => {
      render();
      await waitFor(() => expect(screen.getByText(heading)).toBeInTheDocument());
      expect(screen.getByText(
        'An error occurred while loading this submission. Try reloading this submission.',
        { normalizer: (text) => text.replace(/\s+/g, ' ') },
      )).toBeInTheDocument();
      expect(screen.getByText('Reload submission')).toBeInTheDocument();
      expect(api.fetchSubmission).toHaveBeenCalledTimes(1);
    });

    it('reload refetches the submission and clears the error', async () => {
      const user = userEvent.setup();
      render();
      await waitFor(() => expect(screen.getByText(heading)).toBeInTheDocument());
      await user.click(screen.getByText('Reload submission'));
      await waitFor(() => expect(screen.queryByText(heading)).not.toBeInTheDocument());
      expect(api.fetchSubmission).toHaveBeenCalledTimes(2);
      expect(api.fetchSubmission).toHaveBeenLastCalledWith(testLocationId, 'u1');
    });
  });
});
