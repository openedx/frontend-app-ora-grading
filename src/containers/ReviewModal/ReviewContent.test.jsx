import { screen, waitFor } from '@testing-library/react';

import api from '@src/data/services/lms/api';
import { gradeStatuses, lockStatuses } from '@src/data/services/lms/constants';
import { renderWithProviders } from '@src/test/renderWithProviders';

import { ReviewContent } from './ReviewContent';

jest.mock('@src/data/services/lms/api', () => ({
  initializeApp: jest.fn(),
  fetchSubmission: jest.fn(),
  lockSubmission: jest.fn(),
  unlockSubmission: jest.fn(),
  batchUnlockSubmissions: jest.fn(),
  updateGrade: jest.fn(),
  fetchSubmissionFiles: jest.fn(),
}));

// Children are mocked: they read their own state and are tested on their own.
jest.mock('@src/containers/ReviewModal/ReviewErrors/FetchErrors', () => {
  const FetchErrors = () => <div>FetchErrors</div>;
  return FetchErrors;
});
jest.mock('@src/containers/ReviewModal/ReviewErrors/SubmitErrors', () => {
  const SubmitErrors = () => <div>SubmitErrors</div>;
  return SubmitErrors;
});
jest.mock('@src/containers/ReviewModal/ReviewErrors/LockErrors', () => {
  const LockErrors = () => <div>LockErrors</div>;
  return LockErrors;
});
jest.mock('@src/containers/ReviewModal/ReviewErrors/DownloadErrors', () => {
  const DownloadErrors = () => <div>DownloadErrors</div>;
  return DownloadErrors;
});
jest.mock('@src/containers/ResponseDisplay', () => {
  const ResponseDisplay = () => <div>ResponseDisplay</div>;
  return ResponseDisplay;
});
jest.mock('@src/containers/Rubric', () => {
  const Rubric = () => <div>Rubric</div>;
  return Rubric;
});

const initializeData = {
  courseMetadata: { courseId: 'course-id' },
  oraMetadata: {
    name: 'ora', type: 'individual', prompts: [], rubricConfig: { feedback: 'optional', criteria: [] },
  },
  submissions: {},
};
const submission = {
  gradeStatus: gradeStatuses.ungraded,
  lockStatus: lockStatuses.unlocked,
  gradeData: null,
  response: { text: 'response', files: [] },
};
const openState = { selection: ['u1'], activeIndex: 0, showReview: true };
const render = (gradingState = openState) => renderWithProviders(<ReviewContent />, {
  initializeData,
  gradingState,
});

describe('ReviewContent component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.fetchSubmission.mockResolvedValue(submission);
  });

  it('renders nothing when not loaded and no error', () => {
    api.fetchSubmission.mockReturnValue(new Promise(() => {}));
    const { container } = render();
    expect(container.querySelector('.content-block')).not.toBeInTheDocument();
  });

  it('renders review errors, but not the response, when the fetch failed', async () => {
    api.fetchSubmission.mockRejectedValue(
      Object.assign(new Error(), { response: { status: 500, data: {} } }),
    );
    render();
    await waitFor(() => expect(screen.getByText('FetchErrors')).toBeInTheDocument());
    expect(screen.getByText('SubmitErrors')).toBeInTheDocument();
    expect(screen.getByText('LockErrors')).toBeInTheDocument();
    expect(screen.getByText('DownloadErrors')).toBeInTheDocument();
    expect(screen.queryByText('ResponseDisplay')).not.toBeInTheDocument();
  });

  it('renders the response display, without the rubric, when loaded', async () => {
    render();
    await waitFor(() => expect(screen.getByText('ResponseDisplay')).toBeInTheDocument());
    expect(screen.getByText('FetchErrors')).toBeInTheDocument();
    expect(screen.queryByText('Rubric')).not.toBeInTheDocument();
  });

  it('renders with rubric when showRubric is true and loaded', async () => {
    const { container } = render({ ...openState, showRubric: true });
    await waitFor(() => expect(screen.getByText('Rubric')).toBeInTheDocument());
    expect(container.querySelector('.content-block')).toBeInTheDocument();
    expect(container.querySelector('.flex-nowrap')).toBeInTheDocument();
  });
});
