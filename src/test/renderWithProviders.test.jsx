import { screen } from '@testing-library/react';
import { QueryClient } from '@tanstack/react-query';
import { FormattedMessage } from '@openedx/frontend-base';

import { useGrading } from '@src/data/GradingContext';
import { useCourseMetadata } from '@src/data/hooks';
import { useLocationId } from '@src/data/LocationIdContext';
import { queryKeys } from '@src/data/queryKeys';

import { renderWithProviders, testLocationId } from './renderWithProviders';

const Probe = () => {
  const { selectedSubmissionUUID } = useGrading();
  const { courseId } = useCourseMetadata();
  const locationId = useLocationId();
  return (
    <div>
      <FormattedMessage id="probe" defaultMessage="intl works" description="Test message for the renderWithProviders probe" />
      <span data-testid="selected">{selectedSubmissionUUID}</span>
      <span data-testid="course">{courseId}</span>
      <span data-testid="location">{locationId}</span>
    </div>
  );
};

describe('renderWithProviders', () => {
  it('provides intl, query client, location and grading state, seeded from options', () => {
    const { queryClient } = renderWithProviders(<Probe />, {
      gradingState: { selection: ['u1'], activeIndex: 0 },
      initializeData: { courseMetadata: { courseId: 'course-id' } },
    });
    expect(screen.getByText('intl works')).toBeInTheDocument();
    expect(screen.getByTestId('selected')).toHaveTextContent('u1');
    expect(screen.getByTestId('course')).toHaveTextContent('course-id');
    expect(screen.getByTestId('location')).toHaveTextContent(testLocationId);
    expect(queryClient).toBeInstanceOf(QueryClient);
  });
  it('uses a passed queryClient', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(
      queryKeys.initialize(testLocationId),
      { courseMetadata: { courseId: 'mine' } },
    );
    const result = renderWithProviders(<Probe />, { queryClient });
    expect(result.queryClient).toBe(queryClient);
    expect(screen.getByTestId('course')).toHaveTextContent('mine');
  });
  it('uses a passed locationId, and seeds queries under it', () => {
    renderWithProviders(<Probe />, {
      locationId: 'other-location',
      initializeData: { courseMetadata: { courseId: 'other-course' } },
    });
    expect(screen.getByTestId('location')).toHaveTextContent('other-location');
    expect(screen.getByTestId('course')).toHaveTextContent('other-course');
  });
});
