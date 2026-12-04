import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  MemoryRouter, NavigateFunction, Route, Routes, useNavigate,
} from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { IntlProvider, runPageRules } from '@openedx/frontend-base';

import listViewMessages from '@src/containers/ListView/messages';
import api from '@src/data/services/lms/api';
import fakeData from '@src/data/services/lms/fakeData';
import { createQueryClient } from '@src/test/renderWithProviders';

import Main from '@src/Main';

jest.mock('@src/data/services/lms/api', () => ({
  initializeApp: jest.fn(),
  fetchSubmission: jest.fn(),
}));

jest.mock('react-pdf', () => ({
  Document: () => null,
  Page: () => null,
  pdfjs: { GlobalWorkerOptions: {} },
}));

const locationA = 'block-v1:edX+DemoX+Demo_Course+type@openassessment+block@aaaa';
const locationB = 'block-v1:edX+DemoX+Demo_Course+type@openassessment+block@bbbb';

const initializeData = {
  oraMetadata: fakeData.oraMetadata,
  courseMetadata: fakeData.courseMetadata,
  submissions: fakeData.submissions,
};

// Hands the test the router's navigate function, for a soft navigation like the shell's.
let navigate: NavigateFunction;
const NavigateProbe = () => {
  navigate = useNavigate();
  return null;
};

const renderAt = (url: string, path = 'ora-grading/:locationId') => render(
  <QueryClientProvider client={createQueryClient()}>
    <IntlProvider locale="en">
      <MemoryRouter initialEntries={[url]}>
        <NavigateProbe />
        <Routes>
          <Route path={path} element={<Main />} />
        </Routes>
      </MemoryRouter>
    </IntlProvider>
  </QueryClientProvider>,
);

const renderMain = (locationId = locationA) => renderAt(`/ora-grading/${locationId}`);

const waitForList = () => screen.findByText(listViewMessages.viewAllResponses.defaultMessage);

describe('Main', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(api.initializeApp).mockResolvedValue(initializeData);
    // The review stays loading: these tests are about the page, not the submission.
    jest.mocked(api.fetchSubmission).mockReturnValue(new Promise(() => {}));
  });

  it('sets the document title', async () => {
    renderMain();
    await waitFor(() => expect(document.title).toBe('ORA staff grading | ORA Grading Test Site'));
  });

  it('renders the list in one main landmark', async () => {
    renderMain();
    await waitForList();
    expect(screen.getByRole('main')).toHaveClass('ora-grading-app');
    expect(runPageRules(document)).toEqual([]);
  });

  it('grades the location in the route', async () => {
    renderMain();
    await waitForList();
    expect(api.initializeApp).toHaveBeenCalledTimes(1);
    expect(api.initializeApp).toHaveBeenCalledWith(locationA);
  });

  it('decodes a percent-encoded location in the route', async () => {
    renderAt('/ora-grading/block-v1%3AORG%2B%C4%90%2B2023%2Btype%40openassessment%2Bblock%40abc');
    await waitForList();
    expect(api.initializeApp).toHaveBeenCalledTimes(1);
    expect(api.initializeApp).toHaveBeenCalledWith('block-v1:ORG+Đ+2023+type@openassessment+block@abc');
  });

  it('drops a trailing slash after the location', async () => {
    renderAt(`/ora-grading/${locationA}/`);
    await waitForList();
    expect(api.initializeApp).toHaveBeenCalledTimes(1);
    expect(api.initializeApp).toHaveBeenCalledWith(locationA);
  });

  it('falls back to an empty location when the route has none', async () => {
    renderAt('/ora-grading', 'ora-grading');
    await waitForList();
    expect(screen.getByRole('main')).toHaveClass('ora-grading-app');
    expect(api.initializeApp).toHaveBeenCalledWith('');
  });

  it('resets the grading state on a navigation to another location', async () => {
    const user = userEvent.setup();
    renderMain();
    await waitForList();
    await user.click(screen.getByText(listViewMessages.viewAllResponses.defaultMessage));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(api.fetchSubmission).toHaveBeenCalledWith(locationA, expect.any(String));

    act(() => {
      navigate(`/ora-grading/${locationB}`);
    });

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(api.initializeApp).toHaveBeenLastCalledWith(locationB));
    await waitForList();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(api.fetchSubmission).not.toHaveBeenCalledWith(locationB, expect.anything());
  });
});
