import { screen, waitFor } from '@testing-library/react';

import api from 'data/services/lms/api';
import { renderWithProviders } from 'test/renderWithProviders';
import { DemoWarning } from '.';
import messages from './messages';

jest.mock('data/services/lms/api', () => ({
  initializeApp: jest.fn(),
  fetchSubmission: jest.fn(),
  lockSubmission: jest.fn(),
  unlockSubmission: jest.fn(),
  batchUnlockSubmissions: jest.fn(),
  updateGrade: jest.fn(),
  fetchSubmissionFiles: jest.fn(),
}));

const expectAlert = () => {
  const alert = screen.getByRole('alert');
  expect(alert).toBeInTheDocument();
  expect(alert).toHaveClass('alert-warning');
  expect(alert).toHaveTextContent(messages.demoModeMessage.defaultMessage);
  expect(alert).toHaveTextContent(messages.demoModeHeading.defaultMessage);
};

describe('DemoWarning component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('does not render when the app is enabled', () => {
    const { container } = renderWithProviders(<DemoWarning />, {
      initializeData: { isEnabled: true },
    });
    expect(container.firstChild).toBeNull();
  });

  it('renders alert with warning message when the app is not enabled', () => {
    renderWithProviders(<DemoWarning />, { initializeData: { isEnabled: false } });
    expectAlert();
  });

  it('renders alert while the initialize query is loading', () => {
    api.initializeApp.mockReturnValue(new Promise(() => {}));
    renderWithProviders(<DemoWarning />);
    expectAlert();
  });

  it('hides the alert once the initialize query reports the app as enabled', async () => {
    api.initializeApp.mockResolvedValue({ isEnabled: true });
    renderWithProviders(<DemoWarning />);
    expectAlert();
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    expect(api.initializeApp).toHaveBeenCalledTimes(1);
  });
});
