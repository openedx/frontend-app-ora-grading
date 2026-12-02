import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { resolveRouteByRole } from '@openedx/frontend-base';

import api from '@src/data/services/lms/api';
import { renderWithProviders } from '@src/test/renderWithProviders';
import { ListError } from './ListError';
import messages from './messages';

jest.mock('@openedx/frontend-base', () => ({
  ...jest.requireActual('@openedx/frontend-base'),
  resolveRouteByRole: jest.fn(),
}));

jest.mock('@src/data/services/lms/api', () => ({
  initializeApp: jest.fn(),
  fetchSubmission: jest.fn(),
  lockSubmission: jest.fn(),
  unlockSubmission: jest.fn(),
  batchUnlockSubmissions: jest.fn(),
  updateGrade: jest.fn(),
  fetchSubmissionFiles: jest.fn(),
}));

jest.mock('@src/data/services/lms/urls', () => ({
  openResponse: (courseId) => `api/openResponse/${courseId}`,
}));

const initializeData = {
  courseMetadata: { courseId: 'test-course-id' },
  oraMetadata: { name: 'ora', prompts: [] },
  submissions: {},
};

const renderListError = () => renderWithProviders(<ListError />, { initializeData });

describe('ListError component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resolveRouteByRole.mockReturnValue(null);
  });

  it('renders error alert with proper styling', () => {
    renderListError();
    const alert = screen.getByRole('alert');
    expect(alert).toBeInTheDocument();
    expect(alert).toHaveClass('alert-danger');
  });

  it('displays error heading and message', () => {
    renderListError();
    const heading = screen.getByRole('alert').querySelector('.alert-heading');
    expect(heading).toBeInTheDocument();
    expect(heading).toHaveTextContent(messages.loadErrorHeading.defaultMessage);
  });

  it('links back to the open responses page for the course', () => {
    renderListError();
    const link = screen.getByRole('link', { name: new RegExp(messages.backToResponsesLowercase.defaultMessage) });
    expect(link).toHaveAttribute('href', 'api/openResponse/test-course-id');
  });

  it('links to the Instructor Dashboard open responses tab when the site has its route', () => {
    resolveRouteByRole.mockReturnValue({ url: '/instructor-dashboard/test-course-id', isInternal: true });
    renderListError();
    const link = screen.getByRole('link', { name: new RegExp(messages.backToResponsesLowercase.defaultMessage) });
    expect(link).toHaveAttribute('href', '/instructor-dashboard/test-course-id/open_responses');
  });

  it('displays try again button', () => {
    renderListError();
    const button = screen.getByRole('button');
    expect(button).toBeInTheDocument();
    expect(button).toHaveClass('btn-primary');
    expect(button).toHaveTextContent(messages.reloadSubmissions.defaultMessage);
  });

  it('refetches the initialize data when try again button is clicked', async () => {
    api.initializeApp.mockResolvedValue(initializeData);
    renderListError();
    expect(api.initializeApp).not.toHaveBeenCalled();
    await userEvent.setup().click(screen.getByRole('button'));
    expect(api.initializeApp).toHaveBeenCalledTimes(1);
  });
});
