import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { IntlProvider } from '@edx/frontend-platform/i18n';

import api from 'data/services/lms/api';

import { App } from './App';

jest.mock('data/services/lms/api', () => ({
  initializeApp: jest.fn(),
}));

jest.mock('@edx/frontend-platform/auth', () => ({
  getAuthenticatedHttpClient: jest.fn(),
  getLoginRedirectUrl: jest.fn(),
}));

jest.mock('@edx/frontend-component-footer', () => ({
  FooterSlot: () => <div data-testid="footer">Footer</div>,
}));

// Proves ListView is rendered inside a GradingProvider (useGrading throws otherwise).
jest.mock('containers/ListView', () => function ListView() {
  // eslint-disable-next-line global-require
  const { showReview } = require('data/GradingContext').useGrading();
  return <div data-testid="list-view">List View {String(showReview)}</div>;
});

jest.mock('containers/DemoWarning', () => function DemoWarning() {
  return <div role="alert" data-testid="demo-warning">Demo Warning</div>;
});

jest.mock('@edx/frontend-component-header', () => ({
  LearningHeader: ({ courseTitle, courseNumber, courseOrg }) => (
    <div data-testid="header">
      Header - {courseTitle} {courseNumber} {courseOrg}
    </div>
  ),
}));

const courseMetadata = {
  org: 'test-org',
  number: 'test-101',
  title: 'Test Course',
};

const renderApp = () => render(
  <QueryClientProvider client={new QueryClient()}>
    <IntlProvider locale="en" messages={{}}>
      <App />
    </IntlProvider>
  </QueryClientProvider>,
);

describe('App component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders header with course metadata from the initialize query', async () => {
    api.initializeApp.mockResolvedValue({ courseMetadata, isEnabled: true });
    renderApp();
    expect(await screen.findByText((text) => text.includes('test-org'))).toBeInTheDocument();
    expect(screen.getByText((content) => content.includes('Test Course'))).toBeInTheDocument();
    expect(api.initializeApp).toHaveBeenCalledTimes(1);
  });

  it('renders main content, with ListView inside a GradingProvider', () => {
    api.initializeApp.mockReturnValue(new Promise(() => {}));
    renderApp();
    expect(screen.getByTestId('main')).toBeInTheDocument();
    expect(screen.getByTestId('list-view')).toHaveTextContent('List View false');
  });

  it('renders demo warning until initialize answers (isEnabled defaults to false)', () => {
    api.initializeApp.mockReturnValue(new Promise(() => {}));
    renderApp();
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByTestId('header')).toHaveTextContent('Header -');
  });

  it('does not render demo warning when enabled', async () => {
    api.initializeApp.mockResolvedValue({ courseMetadata, isEnabled: true });
    renderApp();
    await screen.findByText((text) => text.includes('test-org'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('renders demo warning when disabled', async () => {
    api.initializeApp.mockResolvedValue({ courseMetadata, isEnabled: false });
    renderApp();
    await screen.findByText((text) => text.includes('test-org'));
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });
});
