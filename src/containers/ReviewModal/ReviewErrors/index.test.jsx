import { screen } from '@testing-library/react';

import { renderWithProviders } from '@src/test/renderWithProviders';
import { ReviewErrors } from '.';

jest.mock('@src/data/services/lms/api', () => ({
  initializeApp: jest.fn(() => new Promise(() => {})),
  fetchSubmission: jest.fn(),
  lockSubmission: jest.fn(),
  unlockSubmission: jest.fn(),
  batchUnlockSubmissions: jest.fn(),
  updateGrade: jest.fn(),
  fetchSubmissionFiles: jest.fn(),
}));

describe('ReviewErrors component', () => {
  it('renders no error when no request has failed', () => {
    renderWithProviders(<ReviewErrors />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
