import { screen } from '@testing-library/react';

import api from '@src/data/services/lms/api';
import { fileUploadResponseOptions, gradeStatuses, lockStatuses } from '@src/data/services/lms/constants';
import { renderWithProviders } from '@src/test/renderWithProviders';
import { ResponseDisplay } from '.';

jest.mock('@src/data/services/lms/api', () => ({
  initializeApp: jest.fn(),
  fetchSubmission: jest.fn(),
  lockSubmission: jest.fn(),
  unlockSubmission: jest.fn(),
  batchUnlockSubmissions: jest.fn(),
  updateGrade: jest.fn(),
  fetchSubmissionFiles: jest.fn(),
}));

jest.mock('better-react-mathjax', () => ({
  // eslint-disable-next-line react/prop-types
  MathJax: ({ children }) => <div data-testid="mathjax">{children}</div>,
  // eslint-disable-next-line react/prop-types
  MathJaxContext: ({ children }) => <div>{children}</div>,
}));

jest.mock('./PromptDisplay', () => jest.fn(({ prompt }) => (
  <div data-testid="prompt-display">Prompt: {prompt}</div>
)));

jest.mock('./SubmissionFiles', () => jest.fn(({ files }) => (
  <div data-testid="submission-files">Files: {files.length}</div>
)));

jest.mock('./PreviewDisplay', () => jest.fn(({ files }) => (
  <div data-testid="preview-display">Preview: {files.length}</div>
)));

const mockSanitize = jest.fn((text) => text);
jest.mock('dompurify', () => () => ({
  sanitize: (text) => mockSanitize(text),
}));

jest.mock('html-react-parser', () => (text) => text);

const defaultResponse = {
  text: ['some text response here', 'another text response'],
  files: [
    {
      name: 'some file name.jpg',
      description: 'description for the file',
      downloadURL: '/valid-url-wink-wink',
    },
    {
      name: 'file number 2.jpg',
      description: 'description for this file',
      downloadURL: '/url-2',
    },
  ],
};

const renderDisplay = ({
  response = defaultResponse,
  fileUploadResponseConfig = fileUploadResponseOptions.optional,
  prompts = ['prompt one', 'prompt two'],
  withSubmission = true,
} = {}) => renderWithProviders(<ResponseDisplay />, {
  initializeData: {
    courseMetadata: { courseId: 'test-course-id' },
    oraMetadata: {
      name: 'ora',
      type: 'individual',
      prompts: prompts.map((description) => ({ description })),
      // null omits the key entirely
      ...(fileUploadResponseConfig !== null && { fileUploadResponseConfig }),
    },
    submissions: { u1: { submissionUUID: 'u1', username: 'user-1' } },
  },
  gradingState: { selection: ['u1'], activeIndex: 0, showReview: true },
  submissions: withSubmission ? {
    u1: {
      gradeStatus: gradeStatuses.ungraded,
      lockStatus: lockStatuses.unlocked,
      gradeData: null,
      response,
    },
  } : {},
});

describe('ResponseDisplay', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.fetchSubmission.mockReturnValue(new Promise(() => {}));
  });

  it('renders response display container', () => {
    const { container } = renderDisplay();
    expect(container.querySelector('.response-display')).toBeInTheDocument();
  });

  it('displays the selected submission\'s text content in cards', () => {
    const { container } = renderDisplay();
    const textContents = container.querySelectorAll('.response-display-text-content');
    expect(textContents).toHaveLength(defaultResponse.text.length);
    expect(textContents[0]).toHaveTextContent('some text response here');
    expect(textContents[1]).toHaveTextContent('another text response');
  });

  it('does not sanitize the response and prompts again on a re-render', () => {
    const { rerender } = renderDisplay();
    // 2 prompts + 2 responses
    expect(mockSanitize).toHaveBeenCalledTimes(4);
    rerender(<ResponseDisplay />);
    expect(mockSanitize).toHaveBeenCalledTimes(4);
  });

  it('displays submission files when file upload is allowed', () => {
    renderDisplay();
    const submissionFiles = screen.getByTestId('submission-files');
    expect(submissionFiles).toBeInTheDocument();
    expect(submissionFiles).toHaveTextContent('Files: 2');
  });

  it('displays preview display when file upload is allowed', () => {
    renderDisplay();
    const previewDisplay = screen.getByTestId('preview-display');
    expect(previewDisplay).toBeInTheDocument();
    expect(previewDisplay).toHaveTextContent('Preview: 2');
  });

  it('does not display file components when file upload is disabled', () => {
    renderDisplay({ fileUploadResponseConfig: fileUploadResponseOptions.none });
    expect(screen.queryByTestId('submission-files')).not.toBeInTheDocument();
    expect(screen.queryByTestId('preview-display')).not.toBeInTheDocument();
  });

  it('does not display file components when the ORA has no file upload config', () => {
    renderDisplay({ fileUploadResponseConfig: null });
    expect(screen.queryByTestId('submission-files')).not.toBeInTheDocument();
    expect(screen.queryByTestId('preview-display')).not.toBeInTheDocument();
  });

  it('renders empty content when no text response provided', () => {
    const { container } = renderDisplay({ response: { text: [], files: [] } });
    expect(container.querySelectorAll('.response-display-text-content')).toHaveLength(0);
  });

  it('renders empty content while the submission is not loaded', () => {
    const { container } = renderDisplay({ withSubmission: false });
    expect(container.querySelectorAll('.response-display-text-content')).toHaveLength(0);
    expect(screen.getByTestId('submission-files')).toHaveTextContent('Files: 0');
  });

  it('displays single prompt when only one prompt', () => {
    renderDisplay({ prompts: ['only one prompt'] });
    const promptDisplays = screen.queryAllByTestId('prompt-display');
    expect(promptDisplays).toHaveLength(1);
    expect(promptDisplays[0]).toHaveTextContent('only one prompt');
  });

  it('displays multiple prompts when there are multiple prompts', () => {
    renderDisplay();
    const promptDisplays = screen.queryAllByTestId('prompt-display');
    expect(promptDisplays).toHaveLength(2);
    expect(promptDisplays[0]).toHaveTextContent('prompt one');
    expect(promptDisplays[1]).toHaveTextContent('prompt two');
  });
});
