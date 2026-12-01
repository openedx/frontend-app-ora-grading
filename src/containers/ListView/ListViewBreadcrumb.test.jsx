import { screen } from '@testing-library/react';

import { renderWithProviders } from 'test/renderWithProviders';
import { ListViewBreadcrumb } from './ListViewBreadcrumb';

jest.mock('data/services/lms/api', () => ({
  initializeApp: jest.fn(),
  fetchSubmission: jest.fn(),
  lockSubmission: jest.fn(),
  unlockSubmission: jest.fn(),
  batchUnlockSubmissions: jest.fn(),
  updateGrade: jest.fn(),
  fetchSubmissionFiles: jest.fn(),
}));

jest.mock('data/services/lms/urls', () => ({
  openResponse: (courseId) => `openResponseUrl(${courseId})`,
  ora: (courseId, locationId) => `oraUrl(${courseId}, ${locationId})`,
}));

jest.mock('data/constants/app', () => ({
  locationId: () => 'test-location-id',
}));

const courseId = 'test-course-id';
const oraName = 'fake-ora-name';
const initializeData = {
  isEnabled: true,
  courseMetadata: { courseId },
  oraMetadata: { name: oraName, prompts: [] },
  submissions: {},
};

const renderBreadcrumb = () => renderWithProviders(<ListViewBreadcrumb />, { initializeData });

describe('ListViewBreadcrumb component', () => {
  it('renders back to responses link with correct destination', () => {
    renderBreadcrumb();
    const backLink = screen.getAllByRole('link').find(
      link => link.getAttribute('href') === `openResponseUrl(${courseId})`,
    );
    expect(backLink).toBeInTheDocument();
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
      link => link.getAttribute('href') === `oraUrl(${courseId}, test-location-id)`,
    );
    expect(oraLink).toBeInTheDocument();
  });

  it('displays back to responses text', () => {
    renderBreadcrumb();
    expect(screen.getByText('Back to all open responses')).toBeInTheDocument();
  });
});
