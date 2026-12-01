import { screen } from '@testing-library/react';
import { QueryClient } from '@tanstack/react-query';
import { FormattedMessage } from '@edx/frontend-platform/i18n';

import { useGrading } from 'data/GradingContext';
import { useCourseMetadata } from 'data/hooks';
import { queryKeys } from 'data/queryKeys';

import { renderWithProviders } from './renderWithProviders';

const Probe = () => {
  const { selectedSubmissionUUID } = useGrading();
  const { courseId } = useCourseMetadata();
  return (
    <div>
      <FormattedMessage id="probe" defaultMessage="intl works" />
      <span data-testid="selected">{selectedSubmissionUUID}</span>
      <span data-testid="course">{courseId}</span>
    </div>
  );
};

describe('renderWithProviders', () => {
  it('provides intl, query client and grading state, seeded from options', () => {
    const { queryClient } = renderWithProviders(<Probe />, {
      gradingState: { selection: ['u1'], activeIndex: 0 },
      initializeData: { courseMetadata: { courseId: 'course-id' } },
    });
    expect(screen.getByText('intl works')).toBeInTheDocument();
    expect(screen.getByTestId('selected')).toHaveTextContent('u1');
    expect(screen.getByTestId('course')).toHaveTextContent('course-id');
    expect(queryClient).toBeInstanceOf(QueryClient);
  });
  it('uses a passed queryClient', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(queryKeys.initialize(), { courseMetadata: { courseId: 'mine' } });
    const result = renderWithProviders(<Probe />, { queryClient });
    expect(result.queryClient).toBe(queryClient);
    expect(screen.getByTestId('course')).toHaveTextContent('mine');
  });
});
