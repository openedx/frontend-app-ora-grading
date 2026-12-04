import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import api from '@src/data/services/lms/api';
import { useGrading } from '@src/data/hooks';
import { gradeStatuses, lockStatuses } from '@src/data/services/lms/constants';
import { renderWithProviders, testLocationId } from '@src/test/renderWithProviders';
import { SubmissionsTable } from './SubmissionsTable';

jest.mock('@src/data/services/lms/api', () => ({
  initializeApp: jest.fn(),
  fetchSubmission: jest.fn(),
  lockSubmission: jest.fn(),
  unlockSubmission: jest.fn(),
  batchUnlockSubmissions: jest.fn(),
  updateGrade: jest.fn(),
  fetchSubmissionFiles: jest.fn(),
}));

const dates = [
  '2021-12-08 09:06:15.319213+00:00',
  '2021-12-10 18:06:15.319213+00:00',
  '2021-12-11 07:06:15.319213+00:00',
];

const individualSubmissions = {
  'uuid-1': {
    submissionUUID: 'uuid-1',
    username: 'username-1',
    dateSubmitted: dates[0],
    gradeStatus: gradeStatuses.ungraded,
    lockStatus: lockStatuses.unlocked,
    score: {
      pointsEarned: 1,
      pointsPossible: 10,
    },
  },
  'uuid-2': {
    submissionUUID: 'uuid-2',
    username: 'username-2',
    dateSubmitted: dates[1],
    gradeStatus: gradeStatuses.graded,
    lockStatus: lockStatuses.unlocked,
    score: {
      pointsEarned: 9,
      pointsPossible: 10,
    },
  },
  'uuid-3': {
    submissionUUID: 'uuid-3',
    username: 'username-2',
    dateSubmitted: dates[1],
    gradeStatus: gradeStatuses.ungraded,
    lockStatus: lockStatuses.unlocked,
    score: null,
  },
};

const teamSubmissions = {
  'uuid-1': {
    submissionUUID: 'uuid-1',
    teamName: 'teamName-1',
    dateSubmitted: dates[0],
    gradeStatus: gradeStatuses.ungraded,
    lockStatus: lockStatuses.unlocked,
    score: {
      pointsEarned: 1,
      pointsPossible: 10,
    },
  },
  'uuid-2': {
    submissionUUID: 'uuid-2',
    teamName: 'teamName-2',
    dateSubmitted: dates[1],
    gradeStatus: gradeStatuses.graded,
    lockStatus: lockStatuses.unlocked,
    score: {
      pointsEarned: 2,
      pointsPossible: 10,
    },
  },
};

const initializeData = ({ type = 'individual', submissions = individualSubmissions } = {}) => ({
  courseMetadata: { courseId: 'test-course-id' },
  oraMetadata: { name: 'ora', type, prompts: [] },
  submissions,
});

const SelectionProbe = () => {
  const { selection, showReview } = useGrading();
  return <div data-testid="selection">{`${showReview}:${selection.join(',')}`}</div>;
};

const renderTable = (options) => renderWithProviders(
  <SubmissionsTable />,
  { initializeData: initializeData(options) },
);

describe('SubmissionsTable component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.fetchSubmission.mockReturnValue(new Promise(() => {}));
  });

  it('renders DataTable component', () => {
    renderTable();
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('returns empty render when there is no list data', () => {
    const { container } = renderTable({ submissions: {} });
    expect(container.firstChild).toBeNull();
  });

  it('renders individual columns for individual submissions', () => {
    renderTable();
    expect(screen.getByText('Username')).toBeInTheDocument();
    expect(screen.getByText('Learner submission date')).toBeInTheDocument();
  });

  it('renders team columns for team submissions', () => {
    renderTable({ type: 'team', submissions: teamSubmissions });
    expect(screen.getByText('Team name')).toBeInTheDocument();
    expect(screen.getByText('Team submission date')).toBeInTheDocument();
    expect(screen.getByText('teamName-1')).toBeInTheDocument();
  });

  it('formats date correctly', () => {
    renderTable();
    const formattedDate = screen.getAllByText('12/10/2021, 6:06:15 PM');
    expect(formattedDate.length).toBeGreaterThan(0);
  });

  it('formats grade as dash when null', () => {
    renderTable();
    const ungradedBadge = screen.getAllByText('Ungraded')[1].parentElement;
    const score = ungradedBadge.previousSibling;
    expect(score).toHaveTextContent('-');
  });

  it('formats grade as points earned over points possible', () => {
    renderTable();
    expect(screen.getByText('9/10')).toBeInTheDocument();
  });

  it('formats status as StatusBadge component', () => {
    renderTable();
    const gradedBadge = screen.getByText('Grading Completed');
    expect(gradedBadge).toHaveClass('badge-success');
    const ungradedBadge = screen.getAllByText('Ungraded')[0];
    expect(ungradedBadge).toHaveClass('badge-primary');
  });

  it('shows the lock status in place of the grade status for locked submissions', () => {
    renderTable({
      submissions: {
        'uuid-1': { ...individualSubmissions['uuid-1'], lockStatus: lockStatuses.inProgress },
      },
    });
    expect(screen.queryByText('Ungraded')).not.toBeInTheDocument();
  });

  it('opens the review for all rows when "View all responses" is clicked', async () => {
    renderWithProviders(
      <><SubmissionsTable /><SelectionProbe /></>,
      { initializeData: initializeData() },
    );
    expect(screen.getByTestId('selection')).toHaveTextContent('false:');
    await userEvent.setup().click(screen.getByRole('button', { name: 'View all responses' }));
    expect(screen.getByTestId('selection')).toHaveTextContent('true:uuid-1,uuid-2,uuid-3');
    await waitFor(() => expect(api.fetchSubmission).toHaveBeenCalledWith(testLocationId, 'uuid-1'));
    expect(api.fetchSubmission).toHaveBeenCalledTimes(1);
  });
});
