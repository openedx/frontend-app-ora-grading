import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import api from '@src/data/services/lms/api';
import { gradeStatuses, lockStatuses } from '@src/data/services/lms/constants';
import { renderWithProviders, testLocationId } from '@src/test/renderWithProviders';

import { ReviewModal } from '.';
import messages from './messages';
import confirmMessages from './components/messages';

jest.mock('@src/data/services/lms/api', () => ({
  initializeApp: jest.fn(),
  fetchSubmission: jest.fn(),
  lockSubmission: jest.fn(),
  unlockSubmission: jest.fn(),
  batchUnlockSubmissions: jest.fn(),
  updateGrade: jest.fn(),
  fetchSubmissionFiles: jest.fn(),
}));

jest.mock('@src/containers/ReviewModal/ReviewContent', () => {
  const ReviewContent = () => <div>ReviewContent</div>;
  return ReviewContent;
});
jest.mock('@src/containers/ReviewActions', () => {
  const ReviewActions = () => <div>ReviewActions</div>;
  return ReviewActions;
});

const listEntry = (submissionUUID) => ({
  submissionUUID,
  username: `user-${submissionUUID}`,
  teamName: `team-${submissionUUID}`,
  dateSubmitted: '1',
  gradeStatus: gradeStatuses.ungraded,
  lockStatus: lockStatuses.unlocked,
});
const initializeData = {
  courseMetadata: { courseId: 'course-id' },
  oraMetadata: {
    name: 'test-ora-name',
    type: 'individual',
    prompts: [],
    rubricConfig: { feedback: 'optional', criteria: [] },
  },
  submissions: { u1: listEntry('u1'), u2: listEntry('u2') },
};
const submission = (overrides = {}) => ({
  gradeStatus: gradeStatuses.ungraded,
  lockStatus: lockStatuses.unlocked,
  gradeData: null,
  response: { text: 'response', files: [] },
  ...overrides,
});
const openState = { selection: ['u1', 'u2'], activeIndex: 0, showReview: true };

const renderModal = (options = {}) => renderWithProviders(<ReviewModal />, {
  initializeData,
  gradingState: openState,
  ...options,
});
const clickClose = async (user) => {
  await user.click(screen.getByRole('button', { name: /close/i }));
};

describe('ReviewModal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.initializeApp.mockResolvedValue(initializeData);
    api.fetchSubmission.mockResolvedValue(submission());
    api.batchUnlockSubmissions.mockResolvedValue({});
  });

  it('renders nothing of the review when closed', () => {
    renderModal({ gradingState: {} });
    expect(screen.queryByText('ReviewContent')).not.toBeInTheDocument();
    expect(screen.queryByText('ReviewActions')).not.toBeInTheDocument();
    expect(api.fetchSubmission).not.toHaveBeenCalled();
  });

  it('renders the title, actions and content when open', async () => {
    renderModal();
    expect(screen.getByText('test-ora-name')).toBeInTheDocument();
    expect(screen.getByText('ReviewActions')).toBeInTheDocument();
    expect(screen.getByText('ReviewContent')).toBeInTheDocument();
  });

  it('puts the review-modal class on the dialog, which the modal styles depend on', () => {
    renderModal();
    expect(screen.getByRole('dialog')).toHaveClass('review-modal');
  });

  it('shows the loading message until the submission loads', async () => {
    renderModal();
    expect(screen.getByText(messages.loadingResponse.defaultMessage)).toBeInTheDocument();
    await waitFor(() => expect(
      screen.queryByText(messages.loadingResponse.defaultMessage),
    ).not.toBeInTheDocument());
    expect(api.fetchSubmission).toHaveBeenCalledWith(testLocationId, 'u1');
  });

  it('closing without drafts batch-unlocks the selection directly', async () => {
    const user = userEvent.setup();
    renderModal();
    await clickClose(user);
    await waitFor(() => expect(api.batchUnlockSubmissions).toHaveBeenCalledWith(testLocationId, ['u1', 'u2']));
    expect(
      screen.queryByText(confirmMessages.closeReviewConfirmTitle.defaultMessage),
    ).not.toBeInTheDocument();
  });

  describe('closing with drafts', () => {
    const gradingState = { ...openState, gradingData: { u2: { overallFeedback: 'draft' } } };

    it('prompts first, and going back keeps the review open', async () => {
      const user = userEvent.setup();
      renderModal({ gradingState });
      await clickClose(user);
      expect(
        screen.getByText(confirmMessages.closeReviewConfirmTitle.defaultMessage),
      ).toBeInTheDocument();
      expect(api.batchUnlockSubmissions).not.toHaveBeenCalled();
      await user.click(screen.getByRole('button', { name: confirmMessages.goBack.defaultMessage }));
      await waitFor(() => expect(
        screen.queryByText(confirmMessages.closeReviewConfirmTitle.defaultMessage),
      ).not.toBeInTheDocument());
      expect(api.batchUnlockSubmissions).not.toHaveBeenCalled();
      expect(screen.getByText('ReviewContent')).toBeInTheDocument();
    });

    it('confirming batch-unlocks the selection', async () => {
      const user = userEvent.setup();
      renderModal({ gradingState });
      await clickClose(user);
      await user.click(screen.getByRole('button', {
        name: confirmMessages.confirmCloseModalAction.defaultMessage,
      }));
      await waitFor(() => expect(api.batchUnlockSubmissions).toHaveBeenCalledWith(testLocationId, ['u1', 'u2']));
      await waitFor(() => expect(screen.queryByText('ReviewContent')).not.toBeInTheDocument());
    });
  });
});
