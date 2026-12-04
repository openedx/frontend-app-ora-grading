import { screen } from '@testing-library/react';
import { resolveRouteByRole } from '@openedx/frontend-base';

import { renderWithProviders } from '@src/test/renderWithProviders';
import { ListViewBreadcrumb } from './ListViewBreadcrumb';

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
  openResponse: (courseId) => `openResponseUrl(${courseId})`,
  ora: (courseId, locationId) => `oraUrl(${courseId}, ${locationId})`,
}));

const courseId = 'test-course-id';
const oraName = 'fake-ora-name';
const initializeData = {
  courseMetadata: { courseId },
  oraMetadata: { name: oraName, prompts: [] },
  submissions: {},
};

const locationId = 'test-location-id';

const renderBreadcrumb = () => renderWithProviders(<ListViewBreadcrumb />, {
  locationId,
  initializeData,
});

describe('ListViewBreadcrumb component', () => {
  beforeEach(() => {
    resolveRouteByRole.mockReturnValue(null);
  });

  it('renders back to responses link with correct destination', () => {
    renderBreadcrumb();
    const backLink = screen.getAllByRole('link').find(
      link => link.getAttribute('href') === `openResponseUrl(${courseId})`,
    );
    expect(backLink).toBeInTheDocument();
  });

  it('links back to the Instructor Dashboard open responses tab when the site has its route', () => {
    resolveRouteByRole.mockReturnValue({ url: `/instructor-dashboard/${courseId}`, isInternal: true });
    renderBreadcrumb();
    const backLink = screen.getByRole('link', { name: 'Back to all open responses' });
    expect(backLink).toHaveAttribute('href', `/instructor-dashboard/${courseId}/open_responses`);
  });

  it('links back to the legacy dashboard when the Instructor Dashboard route is external', () => {
    resolveRouteByRole.mockReturnValue({ url: 'https://example.com/instructor', isInternal: false });
    renderBreadcrumb();
    const backLink = screen.getByRole('link', { name: 'Back to all open responses' });
    expect(backLink).toHaveAttribute('href', `openResponseUrl(${courseId})`);
  });

  it('displays ORA name in heading', () => {
    renderBreadcrumb();
    const heading = screen.getByText(oraName);
    expect(heading).toBeInTheDocument();
    expect(heading).toHaveClass('h3');
  });

  it('renders ORA link with correct destination', () => {
    renderBreadcrumb();
    const oraLink = screen.getAllByRole('link').find(
      link => link.getAttribute('href') === `oraUrl(${courseId}, ${locationId})`,
    );
    expect(oraLink).toBeInTheDocument();
  });

  it('displays back to responses text', () => {
    renderBreadcrumb();
    expect(screen.getByText('Back to all open responses')).toBeInTheDocument();
  });
});
