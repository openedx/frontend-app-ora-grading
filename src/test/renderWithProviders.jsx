/* eslint-disable import/no-extraneous-dependencies */
import React from 'react';
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { IntlProvider } from '@edx/frontend-platform/i18n';

import { GradingProvider } from 'data/GradingContext';
import { queryKeys } from 'data/queryKeys';

/**
 * A bare QueryClient, on purpose: every option that matters is set on the queries and
 * mutations themselves, and tests should prove it.
 */
export const createQueryClient = () => new QueryClient();

const seedQueryClient = (queryClient, { initializeData, submissions }) => {
  if (initializeData !== undefined) {
    queryClient.setQueryData(queryKeys.initialize(), initializeData);
  }
  Object.entries(submissions || {}).forEach(([submissionUUID, data]) => {
    queryClient.setQueryData(queryKeys.submission(submissionUUID), data);
  });
};

/**
 * Builds a wrapper component with QueryClientProvider, IntlProvider and GradingProvider.
 * @param {object} options
 * @param {QueryClient} [options.queryClient] - defaults to a fresh client
 * @param {object} [options.gradingState] - overlaid on the grading reducer's initial state
 * @param {object} [options.initializeData] - seeds the initialize query
 * @param {object} [options.submissions] - seeds submission queries, keyed by submissionUUID
 * @return {{ wrapper: Component, queryClient: QueryClient }}
 */
export const createWrapper = ({
  queryClient = createQueryClient(),
  gradingState,
  initializeData,
  submissions,
} = {}) => {
  seedQueryClient(queryClient, { initializeData, submissions });
  // eslint-disable-next-line react/prop-types
  const wrapper = ({ children }) => (
    <QueryClientProvider client={queryClient}>
      <IntlProvider locale="en" messages={{}}>
        <GradingProvider initialState={gradingState}>
          {children}
        </GradingProvider>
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
  gradingState,
  initializeData,
  submissions,
  ...renderOptions
} = {}) => {
  const { wrapper, queryClient: client } = createWrapper({
    queryClient,
    gradingState,
    initializeData,
    submissions,
  });
  return { ...render(ui, { wrapper, ...renderOptions }), queryClient: client };
};

export default renderWithProviders;
