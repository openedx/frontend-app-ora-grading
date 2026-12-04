import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import * as download from '@src/data/download';
import { useGrading } from '@src/data/hooks';
import { gradeStatuses, lockStatuses } from '@src/data/services/lms/constants';
import { renderWithProviders, testLocationId } from '@src/test/renderWithProviders';

import { DownloadErrors } from './DownloadErrors';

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
const heading = "Couldn't download files";

const Download = () => {
  const { downloadFiles } = useGrading();
  return <button type="button" onClick={downloadFiles}>download</button>;
};

const renderAndDownload = async () => {
  const user = userEvent.setup();
  renderWithProviders(<><Download /><DownloadErrors /></>, {
    initializeData: {
      submissions: { u1: { submissionUUID: 'u1', username: 'user-u1' } },
      oraMetadata: { name: 'ora' },
    },
    gradingState: { selection: ['u1'], activeIndex: 0, showReview: true },
    submissions: { u1: submission },
  });
  expect(screen.queryByText(heading)).not.toBeInTheDocument();
  await user.click(screen.getByText('download'));
  return user;
};

describe('DownloadErrors component', () => {
  let downloadSpy;
  beforeEach(() => {
    jest.clearAllMocks();
    downloadSpy = jest.spyOn(download, 'downloadFiles')
      .mockRejectedValue(download.DownloadException(['file-1-failed.error', 'file-2.failed']));
  });
  afterEach(() => {
    downloadSpy.mockRestore();
  });

  it('does not render when the download succeeds', async () => {
    downloadSpy.mockResolvedValue();
    await renderAndDownload();
    await waitFor(() => expect(downloadSpy).toHaveBeenCalled());
    expect(screen.queryByText(heading)).not.toBeInTheDocument();
  });

  it('renders the error and lists the failed files', async () => {
    await renderAndDownload();
    await waitFor(() => expect(screen.getByText(heading)).toBeInTheDocument());
    expect(screen.getByText('file-1-failed.error')).toBeInTheDocument();
    expect(screen.getByText('file-2.failed')).toBeInTheDocument();
    expect(downloadSpy).toHaveBeenCalledWith({ locationId: testLocationId, submissionUUID: 'u1', username: 'user-u1' });
  });

  it('renders with no file list when the error has no files', async () => {
    downloadSpy.mockRejectedValue(download.FetchSubmissionFilesException());
    await renderAndDownload();
    await waitFor(() => expect(screen.getByText(heading)).toBeInTheDocument());
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });

  it('dismiss resets the request', async () => {
    const user = await renderAndDownload();
    await waitFor(() => expect(screen.getByText(heading)).toBeInTheDocument());
    await user.click(screen.getByText('Dismiss'));
    await waitFor(() => expect(screen.queryByText(heading)).not.toBeInTheDocument());
    expect(downloadSpy).toHaveBeenCalledTimes(1);
  });

  it('retry downloads the files again', async () => {
    const user = await renderAndDownload();
    await waitFor(() => expect(screen.getByText(heading)).toBeInTheDocument());
    downloadSpy.mockResolvedValue();
    await user.click(screen.getByText('Retry download'));
    await waitFor(() => expect(screen.queryByText(heading)).not.toBeInTheDocument());
    expect(downloadSpy).toHaveBeenCalledTimes(2);
    expect(downloadSpy).toHaveBeenLastCalledWith({ locationId: testLocationId, submissionUUID: 'u1', username: 'user-u1' });
  });
});
