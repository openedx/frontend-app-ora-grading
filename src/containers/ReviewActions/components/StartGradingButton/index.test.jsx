import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import api from '@src/data/services/lms/api';
import { useGrading } from '@src/data/hooks';
import { gradeStatuses, lockStatuses } from '@src/data/services/lms/constants';
import { renderWithProviders, testLocationId } from '@src/test/renderWithProviders';

import { StartGradingButton } from '.';
import messages from '../messages';

jest.mock('@src/data/services/lms/api', () => ({
  initializeApp: jest.fn(),
  fetchSubmission: jest.fn(),
  lockSubmission: jest.fn(),
  unlockSubmission: jest.fn(),
  batchUnlockSubmissions: jest.fn(),
  updateGrade: jest.fn(),
  fetchSubmissionFiles: jest.fn(),
}));

const deferred = () => {
  let resolve;
  const promise = new Promise((res) => {
    resolve = res;
  });
  return { promise, resolve };
};

const Submit = () => {
  const { submitGrade } = useGrading();
  return <button type="button" onClick={submitGrade}>submit</button>;
};

const render = ({ gradeStatus, lockStatus }, ui = <StartGradingButton />) => renderWithProviders(ui, {
  initializeData: {
    submissions: {},
    oraMetadata: { name: 'ora', rubricConfig: { feedback: 'optional', criteria: [] } },
  },
  gradingState: { selection: ['u1'], activeIndex: 0, showReview: true },
  submissions: {
    u1: {
      gradeStatus,
      lockStatus,
      gradeData: null,
      response: { text: 'response', files: [] },
    },
  },
});
const ungraded = { gradeStatus: gradeStatuses.ungraded, lockStatus: lockStatuses.unlocked };
const graded = { gradeStatus: gradeStatuses.graded, lockStatus: lockStatuses.unlocked };
const inProgress = { gradeStatus: gradeStatuses.ungraded, lockStatus: lockStatuses.inProgress };
const overriding = { gradeStatus: gradeStatuses.graded, lockStatus: lockStatuses.inProgress };
const text = (message) => message.defaultMessage;

describe('StartGradingButton', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.lockSubmission.mockResolvedValue({ lockStatus: lockStatuses.inProgress });
    api.unlockSubmission.mockResolvedValue({});
  });

  it('does not render when the submission is locked by someone else', () => {
    const { container } = render({
      gradeStatus: gradeStatuses.ungraded, lockStatus: lockStatuses.locked,
    });
    expect(container.firstChild).toBeNull();
  });

  describe('ungraded', () => {
    it('renders a primary "start grading" button that locks the submission', async () => {
      const user = userEvent.setup();
      render(ungraded);
      const button = screen.getByRole('button', { name: text(messages.startGrading) });
      expect(button).toHaveClass('btn-primary');
      await user.click(button);
      await waitFor(() => expect(api.lockSubmission).toHaveBeenCalledWith(testLocationId, 'u1'));
      expect(api.lockSubmission).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('is disabled while the lock is pending', async () => {
      const lock = deferred();
      api.lockSubmission.mockReturnValue(lock.promise);
      const user = userEvent.setup();
      render(ungraded);
      await user.click(screen.getByRole('button', { name: text(messages.startGrading) }));
      await waitFor(() => expect(
        screen.getByRole('button', { name: text(messages.startGrading) }),
      ).toBeDisabled());
      lock.resolve({ lockStatus: lockStatuses.inProgress });
      const stop = await screen.findByRole('button', { name: text(messages.stopGrading) });
      expect(stop).toBeEnabled();
    });
  });

  describe('graded', () => {
    it('renders "override grade", which opens the override confirm modal', async () => {
      const user = userEvent.setup();
      render(graded);
      await user.click(screen.getByRole('button', { name: text(messages.overrideGrade) }));
      expect(screen.getByText(text(messages.overrideConfirmTitle))).toBeInTheDocument();
      expect(api.lockSubmission).not.toHaveBeenCalled();
    });

    it('going back closes the override modal without locking', async () => {
      const user = userEvent.setup();
      render(graded);
      await user.click(screen.getByRole('button', { name: text(messages.overrideGrade) }));
      await user.click(screen.getByRole('button', { name: text(messages.goBack) }));
      await waitFor(() => expect(
        screen.queryByText(text(messages.overrideConfirmTitle)),
      ).not.toBeInTheDocument());
      expect(api.lockSubmission).not.toHaveBeenCalled();
    });

    it('confirming the override closes the modal and locks the submission', async () => {
      const user = userEvent.setup();
      render(graded);
      await user.click(screen.getByRole('button', { name: text(messages.overrideGrade) }));
      await user.click(screen.getByRole('button', { name: text(messages.overrideConfirmContinue) }));
      await waitFor(() => expect(api.lockSubmission).toHaveBeenCalledWith(testLocationId, 'u1'));
      await waitFor(() => expect(
        screen.queryByText(text(messages.overrideConfirmTitle)),
      ).not.toBeInTheDocument());
    });
  });

  describe('in progress', () => {
    it('renders "stop grading", which opens the stop grading confirm modal', async () => {
      const user = userEvent.setup();
      render(inProgress);
      await user.click(screen.getByRole('button', { name: text(messages.stopGrading) }));
      expect(screen.getByText(text(messages.confirmStopGradingTitle))).toBeInTheDocument();
      expect(api.unlockSubmission).not.toHaveBeenCalled();
    });

    it('going back closes the stop modal without unlocking', async () => {
      const user = userEvent.setup();
      render(inProgress);
      await user.click(screen.getByRole('button', { name: text(messages.stopGrading) }));
      await user.click(screen.getByRole('button', { name: text(messages.goBack) }));
      await waitFor(() => expect(
        screen.queryByText(text(messages.confirmStopGradingTitle)),
      ).not.toBeInTheDocument());
      expect(api.unlockSubmission).not.toHaveBeenCalled();
    });

    it('confirming closes the modal and unlocks the submission', async () => {
      const user = userEvent.setup();
      render(inProgress);
      await user.click(screen.getByRole('button', { name: text(messages.stopGrading) }));
      await user.click(screen.getByRole('button', { name: text(messages.confirmStopGradingAction) }));
      await waitFor(() => expect(api.unlockSubmission).toHaveBeenCalledWith(testLocationId, 'u1'));
      expect(await screen.findByRole('button', { name: text(messages.startGrading) }))
        .toBeInTheDocument();
      expect(screen.queryByText(text(messages.confirmStopGradingTitle))).not.toBeInTheDocument();
    });

    it('shows the override variant of the stop modal when the submission was graded', async () => {
      const user = userEvent.setup();
      render(overriding);
      await user.click(screen.getByRole('button', { name: text(messages.stopGrading) }));
      expect(screen.getByText(text(messages.confirmStopOverrideTitle))).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: text(messages.confirmStopOverrideAction) }));
      await waitFor(() => expect(api.unlockSubmission).toHaveBeenCalledWith(testLocationId, 'u1'));
    });

    it('is disabled while a grade submission is pending', async () => {
      const submit = deferred();
      api.updateGrade.mockReturnValue(submit.promise);
      const user = userEvent.setup();
      render(inProgress, <><Submit /><StartGradingButton /></>);
      // wait for the provider to seed the draft
      await waitFor(() => expect(
        screen.getByRole('button', { name: text(messages.stopGrading) }),
      ).toBeEnabled());
      await user.click(screen.getByText('submit'));
      await waitFor(() => expect(api.updateGrade).toHaveBeenCalled());
      expect(screen.getByRole('button', { name: text(messages.stopGrading) })).toBeDisabled();
      submit.resolve({
        gradeData: {}, gradeStatus: gradeStatuses.graded, lockStatus: lockStatuses.unlocked,
      });
      expect(await screen.findByRole('button', { name: text(messages.overrideGrade) }))
        .toBeEnabled();
    });
  });
});
