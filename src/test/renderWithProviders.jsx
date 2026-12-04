import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { IntlProvider } from '@openedx/frontend-base';

import { GradingProvider } from '@src/data/GradingContext';
import { LocationIdProvider } from '@src/data/LocationIdContext';
import { queryKeys } from '@src/data/queryKeys';

/**
 * The location the providers use unless a test passes its own.
 */
export const testLocationId = 'fake-location-id';

/**
 * A bare QueryClient, on purpose: every option that matters is set on the queries and
 * mutations themselves, and tests should prove it.
 */
export const createQueryClient = () => new QueryClient();

const seedQueryClient = (queryClient, { locationId, initializeData, submissions }) => {
  if (initializeData !== undefined) {
    queryClient.setQueryData(queryKeys.initialize(locationId), initializeData);
  }
  Object.entries(submissions || {}).forEach(([submissionUUID, data]) => {
    queryClient.setQueryData(queryKeys.submission(locationId, submissionUUID), data);
  });
};

/**
 * Builds a wrapper component with QueryClientProvider, IntlProvider, MemoryRouter,
 * LocationIdProvider and GradingProvider.
 * @param {object} options
 * @param {QueryClient} [options.queryClient] - defaults to a fresh client
 * @param {string} [options.locationId] - defaults to testLocationId
 * @param {object} [options.gradingState] - overlaid on the grading reducer's initial state
 * @param {object} [options.initializeData] - seeds the initialize query
 * @param {object} [options.submissions] - seeds submission queries, keyed by submissionUUID
 * @return {{ wrapper: Component, queryClient: QueryClient }}
 */
export const createWrapper = ({
  queryClient = createQueryClient(),
  locationId = testLocationId,
  gradingState,
  initializeData,
  submissions,
} = {}) => {
  seedQueryClient(queryClient, { locationId, initializeData, submissions });
  const wrapper = ({ children }) => (
    <QueryClientProvider client={queryClient}>
      <IntlProvider locale="en" messages={{}}>
        <MemoryRouter>
          <LocationIdProvider value={locationId}>
            <GradingProvider initialState={gradingState}>
              {children}
            </GradingProvider>
          </LocationIdProvider>
        </MemoryRouter>
      </IntlProvider>
    </QueryClientProvider>
  );
  return { wrapper, queryClient };
};

/**
 * render() with all the app's providers. Accepts the same options as createWrapper, plus any
 * other render() option.
 * @return {object} - render result, plus the queryClient
 */
export const renderWithProviders = (ui, {
  queryClient,
  locationId,
  gradingState,
  initializeData,
  submissions,
  ...renderOptions
} = {}) => {
  const { wrapper, queryClient: client } = createWrapper({
    queryClient,
    locationId,
    gradingState,
    initializeData,
    submissions,
  });
  return { ...render(ui, { wrapper, ...renderOptions }), queryClient: client };
};

export default renderWithProviders;
