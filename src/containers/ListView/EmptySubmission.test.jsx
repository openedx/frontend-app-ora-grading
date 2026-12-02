import { screen } from '@testing-library/react';
import { resolveRouteByRole } from '@openedx/frontend-base';
import urls from '@src/data/services/lms/urls';
import { renderWithProviders } from '@src/test/renderWithProviders';
import EmptySubmission from './EmptySubmission';

jest.mock('@openedx/frontend-base', () => ({
  ...jest.requireActual('@openedx/frontend-base'),
  resolveRouteByRole: jest.fn(),
}));

jest.mock('@src/data/services/lms/urls', () => ({
  openResponse: (courseId) => `openResponseUrl(${courseId})`,
}));

jest.mock('./assets/empty-state.svg', () => './assets/empty-state.svg');

describe('EmptySubmission component', () => {
  const props = { courseId: 'test-course-id' };

  beforeEach(() => {
    resolveRouteByRole.mockReturnValue(null);
  });

  it('renders the empty state image with correct alt text', () => {
    renderWithProviders(<EmptySubmission {...props} />);
    expect(screen.getByAltText('empty state')).toBeInTheDocument();
  });

  it('renders the no results found title message', () => {
    renderWithProviders(<EmptySubmission {...props} />);
    expect(screen.getByText('Nothing here yet')).toBeInTheDocument();
  });

  it('renders hyperlink with correct destination URL', () => {
    renderWithProviders(<EmptySubmission {...props} />);
    const hyperlink = screen.getByRole('link');
    expect(hyperlink).toHaveAttribute(
      'href',
      urls.openResponse(props.courseId),
    );
  });

  it('links to the Instructor Dashboard open responses tab when the site has its route', () => {
    resolveRouteByRole.mockReturnValue({ url: '/instructor-dashboard/test-course-id', isInternal: true });
    renderWithProviders(<EmptySubmission {...props} />);
    expect(screen.getByRole('link')).toHaveAttribute(
      'href',
      '/instructor-dashboard/test-course-id/open_responses',
    );
  });

  it('renders the back to responses button', () => {
    renderWithProviders(<EmptySubmission {...props} />);
    expect(screen.getByText('Back to all open responses')).toBeInTheDocument();
  });
});
