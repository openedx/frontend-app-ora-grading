import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import api from '@src/data/services/lms/api';
import { queryKeys } from '@src/data/queryKeys';
import { lockStatuses, gradeStatuses } from '@src/data/services/lms/constants';
import { renderWithProviders, testLocationId } from '@src/test/renderWithProviders';

import { ListView } from '.';
import messages from './messages';

jest.mock('@src/data/services/lms/api', () => ({
  initializeApp: jest.fn(),
  fetchSubmission: jest.fn(),
  lockSubmission: jest.fn(),
  unlockSubmission: jest.fn(),
  batchUnlockSubmissions: jest.fn(),
  updateGrade: jest.fn(),
  fetchSubmissionFiles: jest.fn(),
}));

jest.mock('@src/containers/ReviewModal', () => {
  const ReviewModal = () => <div data-testid="review-modal">ReviewModal</div>;
  return ReviewModal;
});

jest.mock('./ListViewBreadcrumb', () => {
  const ListViewBreadcrumb = () => (
    <div data-testid="breadcrumb">Back to all open responses</div>
  );
  return ListViewBreadcrumb;
});

jest.mock('./SubmissionsTable', () => {
  const SubmissionsTable = () => (
    <div data-testid="submissions-table">SubmissionsTable</div>
  );
  return SubmissionsTable;
});

jest.mock('./EmptySubmission', () => {
  // eslint-disable-next-line react/prop-types
  const EmptySubmission = ({ courseId }) => (
    <div data-testid="empty-submission">
      <h3>Nothing here yet</h3>
      <p>{courseId}</p>
    </div>
  );
  return EmptySubmission;
});

const courseId = 'test-course-id';
const initializeData = (submissions) => ({
  courseMetadata: {
    title: 'course', org: 'org', number: '101', courseId,
  },
  oraMetadata: {
    name: 'ora', type: 'individual', prompts: [], rubricConfig: null,
  },
  submissions,
});
const withSubmissions = initializeData({
  u1: {
    submissionUUID: 'u1',
    username: 'user-1',
    dateSubmitted: '1',
    gradeStatus: gradeStatuses.ungraded,
    lockStatus: lockStatuses.unlocked,
    score: null,
  },
});
const httpError = (status, data) => Object.assign(new Error(`HTTP ${status}`), {
  response: { status, data },
});
const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const spinner = () => document.querySelector('.pgn__spinner');
const reloadButton = () => screen.queryByRole('button', { name: messages.reloadSubmissions.defaultMessage });

describe('ListView component', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('refetches on a fresh mount, once everything has unmounted', async () => {
    api.initializeApp.mockResolvedValue(withSubmissions);
    const first = renderWithProviders(<ListView />);
    await screen.findByTestId('submissions-table');
    first.unmount();
    // gcTime: 0 drops the query on the next tick.
    await act(() => new Promise((resolve) => {
      setTimeout(resolve, 10);
    }));

    renderWithProviders(<ListView />, { queryClient: first.queryClient });
    await screen.findByTestId('submissions-table');
    expect(api.initializeApp).toHaveBeenCalledTimes(2);
  });

  it('displays the loading spinner and message while the initialize query is fetching', () => {
    api.initializeApp.mockReturnValue(new Promise(() => {}));
    renderWithProviders(<ListView />);
    expect(screen.getByText(messages.loadingResponses.defaultMessage)).toBeInTheDocument();
    expect(spinner()).toBeInTheDocument();
    expect(screen.queryByTestId('submissions-table')).not.toBeInTheDocument();
    expect(reloadButton()).not.toBeInTheDocument();
  });

  it('fetches the initialize data exactly once on mount', async () => {
    api.initializeApp.mockResolvedValue(withSubmissions);
    renderWithProviders(<ListView />);
    await screen.findByTestId('submissions-table');
    expect(api.initializeApp).toHaveBeenCalledTimes(1);
  });

  it('displays ListViewBreadcrumb and SubmissionsTable once loaded with data', async () => {
    api.initializeApp.mockResolvedValue(withSubmissions);
    renderWithProviders(<ListView />);
    expect(await screen.findByTestId('submissions-table')).toBeInTheDocument();
    expect(screen.getByTestId('breadcrumb')).toBeInTheDocument();
    expect(screen.queryByTestId('empty-submission')).not.toBeInTheDocument();
    expect(spinner()).not.toBeInTheDocument();
  });

  it('displays EmptySubmission with the course id when loaded but has no submission data', async () => {
    api.initializeApp.mockResolvedValue(initializeData({}));
    renderWithProviders(<ListView />);
    const empty = await screen.findByTestId('empty-submission');
    expect(empty).toHaveTextContent(courseId);
    expect(screen.queryByTestId('breadcrumb')).not.toBeInTheDocument();
    expect(screen.queryByTestId('submissions-table')).not.toBeInTheDocument();
    expect(spinner()).not.toBeInTheDocument();
  });

  it('shows the spinner again while the initialize query refetches', async () => {
    const { queryClient } = renderWithProviders(<ListView />, { initializeData: withSubmissions });
    expect(screen.getByTestId('submissions-table')).toBeInTheDocument();
    expect(api.initializeApp).not.toHaveBeenCalled();

    const refetch = deferred();
    api.initializeApp.mockReturnValue(refetch.promise);
    act(() => {
      queryClient.invalidateQueries({ queryKey: queryKeys.initialize(testLocationId) });
    });

    await waitFor(() => expect(spinner()).toBeInTheDocument());
    expect(screen.queryByTestId('submissions-table')).not.toBeInTheDocument();

    await act(async () => {
      refetch.resolve(withSubmissions);
    });
    expect(await screen.findByTestId('submissions-table')).toBeInTheDocument();
    expect(spinner()).not.toBeInTheDocument();
  });

  it('displays ListError on failure, after exactly one request', async () => {
    api.initializeApp.mockRejectedValue(httpError(500));
    renderWithProviders(<ListView />);
    await waitFor(() => expect(reloadButton()).toBeInTheDocument());
    expect(spinner()).not.toBeInTheDocument();
    expect(screen.queryByTestId('submissions-table')).not.toBeInTheDocument();
    expect(api.initializeApp).toHaveBeenCalledTimes(1);
  });

  it('reloads through the API when ListError\'s reload button is clicked', async () => {
    api.initializeApp.mockRejectedValue(httpError(500));
    renderWithProviders(<ListView />);
    await waitFor(() => expect(reloadButton()).toBeInTheDocument());
    const callsBefore = api.initializeApp.mock.calls.length;

    const retry = deferred();
    api.initializeApp.mockReturnValueOnce(retry.promise);
    await userEvent.setup().click(reloadButton());

    expect(api.initializeApp).toHaveBeenCalledTimes(callsBefore + 1);
    await waitFor(() => expect(spinner()).toBeInTheDocument());
    expect(reloadButton()).not.toBeInTheDocument();

    await act(async () => {
      retry.resolve(withSubmissions);
    });
    expect(await screen.findByTestId('submissions-table')).toBeInTheDocument();
    expect(reloadButton()).not.toBeInTheDocument();
  });

  it('always displays ReviewModal regardless of state', async () => {
    api.initializeApp.mockReturnValue(new Promise(() => {}));
    const loading = renderWithProviders(<ListView />);
    expect(screen.getByTestId('review-modal')).toBeInTheDocument();
    loading.unmount();

    renderWithProviders(<ListView />, { initializeData: withSubmissions });
    expect(screen.getByTestId('review-modal')).toBeInTheDocument();
  });

  it('displays ReviewModal alongside ListError', async () => {
    api.initializeApp.mockRejectedValue(httpError(500));
    renderWithProviders(<ListView />);
    await waitFor(() => expect(reloadButton()).toBeInTheDocument());
    expect(screen.getByTestId('review-modal')).toBeInTheDocument();
  });
});
