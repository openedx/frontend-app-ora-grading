import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import * as download from '@src/data/download';
import { renderWithProviders, testLocationId } from '@src/test/renderWithProviders';
import { FileDownload, statusMapping } from './FileDownload';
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

jest.mock('@src/data/download', () => ({
  downloadFiles: jest.fn(),
}));

const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const initializeData = {
  courseMetadata: { courseId: 'test-course-id' },
  oraMetadata: { name: 'ora', type: 'individual', prompts: [] },
  submissions: { u1: { submissionUUID: 'u1', username: 'user-1' } },
};

const renderButton = () => renderWithProviders(<FileDownload />, {
  initializeData,
  gradingState: { selection: ['u1'], activeIndex: 0 },
});

const clickButton = () => userEvent.setup().click(screen.getByRole('button'));

describe('FileDownload', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders StatefulButton with default state when idle', () => {
    renderButton();
    const button = screen.getByRole('button');
    expect(button).toBeInTheDocument();
    expect(button).toHaveClass('pgn__stateful-btn-state-default');
    expect(button).toHaveTextContent(messages.downloadFiles.defaultMessage);
  });

  it('downloads the selected submission\'s files when clicked', async () => {
    download.downloadFiles.mockResolvedValue();
    renderButton();
    await clickButton();
    await waitFor(() => expect(download.downloadFiles).toHaveBeenCalledTimes(1));
    expect(download.downloadFiles).toHaveBeenCalledWith({ locationId: testLocationId, submissionUUID: 'u1', username: 'user-1' });
  });

  it('renders with pending state while the download is pending', async () => {
    download.downloadFiles.mockReturnValue(new Promise(() => {}));
    renderButton();
    await clickButton();
    const button = await screen.findByText(messages.downloading.defaultMessage);
    const statefulButton = button.closest('button');
    expect(statefulButton).toHaveClass('pgn__stateful-btn-state-pending');
    expect(statefulButton).toHaveAttribute('aria-disabled', 'true');
  });

  it('renders with completed state when the download succeeds', async () => {
    const request = deferred();
    download.downloadFiles.mockReturnValue(request.promise);
    renderButton();
    await clickButton();
    await act(async () => {
      request.resolve();
    });
    await waitFor(() => expect(screen.getByRole('button')).toHaveClass('pgn__stateful-btn-state-completed'));
  });

  it('renders with failed state when the download fails', async () => {
    download.downloadFiles.mockRejectedValue(new Error('failed'));
    renderButton();
    await clickButton();
    await waitFor(() => expect(screen.getByRole('button')).toHaveClass('pgn__stateful-btn-state-failed'));
    expect(screen.getByRole('button')).toHaveTextContent(messages.retryDownload.defaultMessage);
  });

  it('maps mutation statuses to button states correctly', () => {
    expect(statusMapping.idle).toBe('default');
    expect(statusMapping.pending).toBe('pending');
    expect(statusMapping.success).toBe('completed');
    expect(statusMapping.error).toBe('failed');
  });
});
