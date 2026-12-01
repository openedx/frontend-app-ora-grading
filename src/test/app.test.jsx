/* eslint-disable import/no-extraneous-dependencies */
import React from 'react';
import {
  act,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClientProvider } from '@tanstack/react-query';
import { IntlProvider } from '@edx/frontend-platform/i18n';

import api from 'data/services/lms/api';
import urls from 'data/services/lms/urls';
import fakeData from 'data/services/lms/fakeData';
import lmsMessages from 'data/services/lms/messages';
import { ErrorStatuses } from 'data/constants/requests';
import { queryKeys } from 'data/queryKeys';
import { gradeStatuses, lockStatuses } from 'data/services/lms/constants';
import listViewMessages from 'containers/ListView/messages';
import reviewModalMessages from 'containers/ReviewModal/messages';
import closeConfirmMessages from 'containers/ReviewModal/components/messages';
import reviewErrorMessages from 'containers/ReviewModal/ReviewErrors/messages';
import reviewActionsMessages from 'containers/ReviewActions/messages';
import reviewActionsComponentsMessages from 'containers/ReviewActions/components/messages';
import rubricMessages from 'containers/Rubric/messages';
import { createQueryClient } from 'test/renderWithProviders';

import App from 'App';

/**
 * Integration tests: the real App, GradingProvider and containers, with only the LMS API
 * (data/services/lms/api) mocked, backed by a small in-memory "server" built from fakeData.
 */

jest.mock('data/services/lms/api', () => ({
  initializeApp: jest.fn(),
  fetchSubmission: jest.fn(),
  fetchSubmissionFiles: jest.fn(),
  fetchSubmissionStatus: jest.fn(),
  lockSubmission: jest.fn(),
  unlockSubmission: jest.fn(),
  updateGrade: jest.fn(),
  batchUnlockSubmissions: jest.fn(),
}));

jest.mock('@edx/frontend-platform/auth', () => ({
  getAuthenticatedHttpClient: jest.fn(),
  getLoginRedirectUrl: jest.fn(),
}));

jest.mock('@edx/frontend-component-header', () => ({
  LearningHeader: () => 'Header',
}));

jest.mock('@edx/frontend-component-footer', () => ({
  FooterSlot: () => 'Footer',
}));

jest.mock('react-pdf', () => ({
  Document: () => <div>Document</div>,
  Image: () => <div>Image</div>,
  Page: () => <div>Page</div>,
  PDFViewer: jest.fn(() => null),
  StyleSheet: { create: () => {} },
  Text: () => <div>Text</div>,
  View: () => <div>View</div>,
  pdfjs: { GlobalWorkerOptions: {} },
}));

const { rubricConfig } = fakeData.oraMetadata;
const submissionUUIDs = [0, 1, 2, 3, 4].map(fakeData.ids.submissionUUID);

const initializeData = {
  isEnabled: true,
  oraMetadata: fakeData.oraMetadata,
  courseMetadata: fakeData.courseMetadata,
  submissions: fakeData.submissions,
};

const httpError = (status, data) => Object.assign(new Error(`HTTP ${status}`), {
  response: { status, data },
});

const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
};

/**
 * In-memory server state: one entry per submission, seeded from fakeData and updated by the
 * lock, unlock and grade calls, so refetches see what earlier calls did.
 */
let server;
const serverSubmission = (submissionUUID) => {
  if (!server[submissionUUID]) {
    server[submissionUUID] = fakeData.mockSubmission(submissionUUID);
  }
  return server[submissionUUID];
};

const mockApi = () => {
  server = {};
  api.initializeApp.mockImplementation(() => Promise.resolve(initializeData));
  api.fetchSubmission.mockImplementation(
    (submissionUUID) => Promise.resolve({ ...serverSubmission(submissionUUID) }),
  );
  api.lockSubmission.mockImplementation((submissionUUID) => {
    serverSubmission(submissionUUID).lockStatus = lockStatuses.inProgress;
    return Promise.resolve({ lockStatus: lockStatuses.inProgress });
  });
  api.unlockSubmission.mockImplementation((submissionUUID) => {
    serverSubmission(submissionUUID).lockStatus = lockStatuses.unlocked;
    return Promise.resolve({ lockStatus: lockStatuses.unlocked });
  });
  api.updateGrade.mockImplementation((submissionUUID, gradeData) => {
    const result = {
      gradeData,
      gradeStatus: gradeStatuses.graded,
      lockStatus: lockStatuses.unlocked,
    };
    Object.assign(serverSubmission(submissionUUID), result);
    return Promise.resolve(result);
  });
  api.batchUnlockSubmissions.mockImplementation(() => Promise.resolve({}));
};

/*************************************************
 * Rendering and element access
 *************************************************/

let user;

let queryClient;

const renderApp = () => {
  queryClient = createQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <IntlProvider locale="en" messages={{}}>
        <App />
      </IntlProvider>
    </QueryClientProvider>,
  );
};

const dialog = () => within(screen.getByRole('dialog'));
const nextNav = () => dialog().getByLabelText(reviewActionsComponentsMessages.loadNext.defaultMessage);
const prevNav = () => dialog().getByLabelText(
  reviewActionsComponentsMessages.loadPrevious.defaultMessage,
);
const statusText = (index) => {
  const { gradeStatus, lockStatus } = fakeData.mockSubmission(submissionUUIDs[index]);
  return lmsMessages[lockStatus === lockStatuses.unlocked ? gradeStatus : lockStatus]
    .defaultMessage;
};
const reviewLoading = () => screen.queryByText(reviewModalMessages.loadingResponse.defaultMessage);
const listLoading = () => screen.queryByText(listViewMessages.loadingResponses.defaultMessage);

const criterionOption = (criterionIndex, optionIndex) => {
  const criterion = rubricConfig.criteria[criterionIndex];
  return screen.getByRole('dialog').querySelector(
    `input[name="${criterion.name}"][value="${criterion.options[optionIndex].name}"]`,
  );
};
const criterionFeedback = (index) => dialog().getAllByTestId('criterion-feedback-input')[index];
// The only rubric textarea that is not a criterion's.
const overallFeedbackInput = () => screen.getByRole('dialog').querySelector(
  'textarea:not([data-testid="criterion-feedback-input"])',
);

/*************************************************
 * Flows
 *************************************************/

const waitForList = async () => {
  await screen.findByText(listViewMessages.viewAllResponses.defaultMessage);
};

/** Selects the first 5 rows and opens them for review. */
const openSelection = async () => {
  const rows = screen.getByRole('table').querySelectorAll('tbody tr');
  for (let i = 0; i < 5; i++) {
    // eslint-disable-next-line no-await-in-loop
    await user.click(within(rows.item(i)).getByTitle('Toggle Row Selected'));
  }
  await user.click(screen.getByText('View selected responses (5)'));
  await screen.findByRole('dialog');
};

/** Waits for the active submission to finish loading. */
const waitForSubmission = async (index) => {
  await waitFor(() => expect(reviewLoading()).not.toBeInTheDocument());
  expect(dialog().getByText(fakeData.ids.username(index))).toBeVisible();
};

const startGrading = async () => {
  await user.click(
    await dialog().findByText(reviewActionsComponentsMessages.startGrading.defaultMessage),
  );
};

const selectedOptions = [1, 2];
const feedback = ['feedback 0', 'feedback 1'];
const overallFeedback = 'some overall feedback';

const fillRubric = async () => {
  await user.click(criterionOption(0, selectedOptions[0]));
  await user.type(criterionFeedback(0), feedback[0]);
  await user.click(criterionOption(1, selectedOptions[1]));
  await user.type(criterionFeedback(1), feedback[1]);
  await user.type(overallFeedbackInput(), overallFeedback);
};

const expectRubricFilled = () => {
  expect(criterionOption(0, selectedOptions[0])).toBeChecked();
  expect(criterionOption(1, selectedOptions[1])).toBeChecked();
  expect(criterionFeedback(0)).toHaveValue(feedback[0]);
  expect(criterionFeedback(1)).toHaveValue(feedback[1]);
  expect(overallFeedbackInput()).toHaveValue(overallFeedback);
};

const expectedGradeData = () => expect.objectContaining({
  overallFeedback,
  criteria: [
    expect.objectContaining({
      selectedOption: rubricConfig.criteria[0].options[selectedOptions[0]].name,
      feedback: feedback[0],
    }),
    expect.objectContaining({
      selectedOption: rubricConfig.criteria[1].options[selectedOptions[1]].name,
      feedback: feedback[1],
    }),
  ],
});

describe('ORA grading app integration tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockApi();
    user = userEvent.setup();
  });

  test('initialization: loading, failure, reload and success', async () => {
    const firstLoad = deferred();
    api.initializeApp.mockReturnValueOnce(firstLoad.promise);
    renderApp();

    expect(listLoading()).toBeVisible();
    expect(api.initializeApp).toHaveBeenCalledTimes(1);

    await act(async () => { firstLoad.reject(httpError(ErrorStatuses.badRequest)); });
    expect(
      await screen.findByText(listViewMessages.loadErrorHeading.defaultMessage),
    ).toBeVisible();
    expect(
      screen.getByText(listViewMessages.backToResponsesLowercase.defaultMessage).closest('a'),
    ).toHaveAttribute('href', urls.openResponse(''));
    expect(api.initializeApp).toHaveBeenCalledTimes(1);

    const retry = deferred();
    api.initializeApp.mockReturnValueOnce(retry.promise);
    await user.click(screen.getByText(listViewMessages.reloadSubmissions.defaultMessage));
    await waitFor(() => expect(listLoading()).toBeVisible());
    expect(api.initializeApp).toHaveBeenCalledTimes(2);

    await act(async () => { retry.resolve(initializeData); });
    await waitForList();
    expect(screen.getByRole('table').querySelectorAll('tbody tr')).toHaveLength(10);
    expect(screen.getByText(fakeData.ids.username(0))).toBeVisible();
    expect(api.initializeApp).toHaveBeenCalledTimes(2);
  });

  describe('with the list loaded', () => {
    beforeEach(async () => {
      renderApp();
      await waitForList();
    });

    test('opening a selection shows the review, with navigation blocked while loading', async () => {
      const fetch = deferred();
      api.fetchSubmission.mockReturnValueOnce(fetch.promise);
      await openSelection();

      expect(api.fetchSubmission).toHaveBeenCalledTimes(1);
      expect(api.fetchSubmission).toHaveBeenCalledWith(submissionUUIDs[0]);
      expect(dialog().getByText(fakeData.ids.username(0))).toBeVisible();
      expect(reviewLoading()).toBeVisible();
      expect(nextNav()).toBeDisabled();
      expect(prevNav()).toBeDisabled();

      await act(async () => { fetch.resolve(fakeData.mockSubmission(submissionUUIDs[0])); });
      await waitForSubmission(0);
      expect(dialog().getByText(statusText(0))).toBeVisible();
      expect(nextNav()).toBeEnabled();
      expect(prevNav()).toBeDisabled();
    });

    test('a failed submission fetch shows an error, and reloads on retry', async () => {
      api.fetchSubmission.mockRejectedValueOnce(httpError(ErrorStatuses.badRequest));
      await openSelection();

      expect(
        await dialog().findByText(reviewErrorMessages.loadErrorHeading.defaultMessage),
      ).toBeVisible();
      expect(api.fetchSubmission).toHaveBeenCalledTimes(1);

      await user.click(dialog().getByText(reviewErrorMessages.reloadSubmission.defaultMessage));
      await waitForSubmission(0);
      expect(api.fetchSubmission).toHaveBeenCalledTimes(2);
      expect(
        dialog().queryByText(reviewErrorMessages.loadErrorHeading.defaultMessage),
      ).not.toBeInTheDocument();
    });

    test('a failed list reload after closing the review stays failed, without looping', async () => {
      await openSelection();
      await waitForSubmission(0);

      api.initializeApp.mockRejectedValue(httpError(ErrorStatuses.serverError));
      await user.click(dialog().getAllByRole('button', { name: /close/i })[0]);
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

      expect(
        await screen.findByText(listViewMessages.loadErrorHeading.defaultMessage),
      ).toBeVisible();
      // Give a refetch loop the chance to show itself.
      await act(() => new Promise((resolve) => { setTimeout(resolve, 50); }));
      expect(screen.getByText(listViewMessages.loadErrorHeading.defaultMessage)).toBeVisible();
      expect(api.initializeApp).toHaveBeenCalledTimes(2);

      // The reload button still works.
      api.initializeApp.mockImplementation(() => Promise.resolve(initializeData));
      await user.click(screen.getByText(listViewMessages.reloadSubmissions.defaultMessage));
      await waitForList();
      expect(api.initializeApp).toHaveBeenCalledTimes(3);
    });

    test('a failed refetch of a loaded submission stays failed, without looping', async () => {
      await openSelection();
      await waitForSubmission(0);

      api.fetchSubmission.mockRejectedValue(httpError(ErrorStatuses.serverError));
      act(() => {
        queryClient.invalidateQueries({ queryKey: queryKeys.submission(submissionUUIDs[0]) });
      });

      expect(
        await dialog().findByText(reviewErrorMessages.loadErrorHeading.defaultMessage),
      ).toBeVisible();
      await act(() => new Promise((resolve) => { setTimeout(resolve, 50); }));
      expect(dialog().getByText(reviewErrorMessages.loadErrorHeading.defaultMessage)).toBeVisible();
      expect(api.fetchSubmission).toHaveBeenCalledTimes(2);

      // The reload button still works.
      api.fetchSubmission.mockImplementation(
        (submissionUUID) => Promise.resolve({ ...serverSubmission(submissionUUID) }),
      );
      await user.click(dialog().getByText(reviewErrorMessages.reloadSubmission.defaultMessage));
      await waitForSubmission(0);
      expect(api.fetchSubmission).toHaveBeenCalledTimes(3);
    });

    test('stepping next through the selection and back, one fetch per step', async () => {
      await openSelection();
      let showRubric = false;
      const verifyStep = async (index) => {
        await waitForSubmission(index);
        expect(api.fetchSubmission).toHaveBeenLastCalledWith(submissionUUIDs[index]);
        expect(dialog().getByText(statusText(index))).toBeVisible();
        // A submission already in progress shows the rubric, which then stays shown.
        const { lockStatus } = fakeData.mockSubmission(submissionUUIDs[index]);
        showRubric = showRubric || lockStatus === lockStatuses.inProgress;
        const rubricButton = showRubric
          ? reviewActionsMessages.hideRubric
          : reviewActionsMessages.showRubric;
        expect(dialog().getByText(rubricButton.defaultMessage)).toBeVisible();
        expect(dialog().queryByText(rubricMessages.rubric.defaultMessage) !== null)
          .toEqual(showRubric);
        if (index > 0) { expect(prevNav()).toBeEnabled(); } else { expect(prevNav()).toBeDisabled(); }
        if (index < 4) { expect(nextNav()).toBeEnabled(); } else { expect(nextNav()).toBeDisabled(); }
      };

      await verifyStep(0);
      for (let i = 1; i < 5; i++) {
        // eslint-disable-next-line no-await-in-loop
        await user.click(nextNav());
        // eslint-disable-next-line no-await-in-loop
        await verifyStep(i);
      }
      for (let i = 3; i >= 0; i--) {
        // eslint-disable-next-line no-await-in-loop
        await user.click(prevNav());
        // eslint-disable-next-line no-await-in-loop
        await verifyStep(i);
      }
      expect(api.fetchSubmission).toHaveBeenCalledTimes(9);
    });

    describe('grading', () => {
      beforeEach(async () => {
        await openSelection();
        await waitForSubmission(0);
      });

      test('start grading (lock), fill in the rubric, and submit', async () => {
        await startGrading();
        expect(
          await dialog().findByText(rubricMessages.submitGrade.defaultMessage),
        ).toBeVisible();
        expect(api.lockSubmission).toHaveBeenCalledTimes(1);
        expect(api.lockSubmission).toHaveBeenCalledWith(submissionUUIDs[0]);
        expect(dialog().getByText(lmsMessages[lockStatuses.inProgress].defaultMessage)).toBeVisible();

        await fillRubric();
        expectRubricFilled();

        await user.click(dialog().getByText(rubricMessages.submitGrade.defaultMessage));
        expect(
          await dialog().findByText(rubricMessages.gradeSubmitted.defaultMessage),
        ).toBeVisible();
        expect(api.updateGrade).toHaveBeenCalledTimes(1);
        expect(api.updateGrade).toHaveBeenCalledWith(submissionUUIDs[0], expectedGradeData());
        expect(dialog().getByText(lmsMessages.graded.defaultMessage)).toBeVisible();
        expect(
          dialog().getByText(reviewActionsComponentsMessages.overrideGrade.defaultMessage),
        ).toBeVisible();
        // The submitted grade is shown read-only.
        expect(overallFeedbackInput()).toHaveValue(overallFeedback);
        expect(overallFeedbackInput()).toBeDisabled();
      });

      test('submitting with missing required feedback shows validation, without a request', async () => {
        await startGrading();
        await dialog().findByText(rubricMessages.submitGrade.defaultMessage);
        await user.click(dialog().getByText(rubricMessages.submitGrade.defaultMessage));
        expect(
          await dialog().findByText(rubricMessages.overallFeedbackError.defaultMessage),
        ).toBeVisible();
        expect(api.updateGrade).not.toHaveBeenCalled();
      });

      test('a draft survives stepping next and back', async () => {
        await startGrading();
        await dialog().findByText(rubricMessages.submitGrade.defaultMessage);
        await fillRubric();

        await user.click(nextNav());
        await waitForSubmission(1);
        await user.click(prevNav());
        await waitForSubmission(0);

        expect(api.fetchSubmission).toHaveBeenCalledTimes(3);
        expect(dialog().getByText(lmsMessages[lockStatuses.inProgress].defaultMessage)).toBeVisible();
        expectRubricFilled();
      });

      test('a contested lock (409) shows the contested error and the new lock status', async () => {
        api.lockSubmission.mockRejectedValueOnce(
          httpError(ErrorStatuses.conflict, { lockStatus: lockStatuses.locked }),
        );
        await startGrading();

        const lockError = await dialog().findAllByText(
          reviewErrorMessages.errorLockContestedHeading.defaultMessage,
        );
        expect(lockError.length).toBeGreaterThan(0);
        expect(api.lockSubmission).toHaveBeenCalledTimes(1);
        // The lock status from the error body is applied: someone else holds the lock.
        expect(dialog().getByText(lmsMessages.locked.defaultMessage)).toBeVisible();
        expect(
          dialog().queryByText(reviewActionsComponentsMessages.startGrading.defaultMessage),
        ).not.toBeInTheDocument();
        expect(
          dialog().queryByText(rubricMessages.submitGrade.defaultMessage),
        ).not.toBeInTheDocument();
      });

      test('a 409 on submit ends grading with the server\'s grade', async () => {
        const serverGrade = {
          score: { pointsEarned: 3, pointsPossible: 6 },
          overallFeedback: 'graded by someone else',
          criteria: [
            { name: 'firstCriterion', selectedOption: 'excellent', feedback: 'theirs 0' },
            { name: 'second criterion', selectedOption: 'poor', feedback: 'theirs 1' },
          ],
        };
        api.updateGrade.mockRejectedValueOnce(httpError(ErrorStatuses.conflict, {
          gradeData: serverGrade,
          gradeStatus: gradeStatuses.graded,
          lockStatus: lockStatuses.unlocked,
        }));
        await startGrading();
        await dialog().findByText(rubricMessages.submitGrade.defaultMessage);
        await fillRubric();
        await user.click(dialog().getByText(rubricMessages.submitGrade.defaultMessage));

        expect(
          await dialog().findByText(reviewErrorMessages.errorSubmittingGradeHeading.defaultMessage),
        ).toBeVisible();
        expect(api.updateGrade).toHaveBeenCalledTimes(1);
        expect(dialog().getByText(lmsMessages.graded.defaultMessage)).toBeVisible();
        expect(
          dialog().getByText(reviewActionsComponentsMessages.overrideGrade.defaultMessage),
        ).toBeVisible();
        expect(
          dialog().queryByText(rubricMessages.submitGrade.defaultMessage),
        ).not.toBeInTheDocument();
        expect(overallFeedbackInput()).toHaveValue(serverGrade.overallFeedback);
        expect(overallFeedbackInput()).toBeDisabled();
        expect(criterionFeedback(0)).toHaveValue('theirs 0');
        expect(criterionOption(0, 3)).toBeChecked();
      });

      test('closing with a draft prompts, then batch-unlocks and reloads the list', async () => {
        await startGrading();
        await dialog().findByText(rubricMessages.submitGrade.defaultMessage);
        await user.type(overallFeedbackInput(), overallFeedback);

        await user.click(dialog().getAllByRole('button', { name: /close/i })[0]);
        expect(
          await screen.findByText(closeConfirmMessages.closeReviewConfirmTitle.defaultMessage),
        ).toBeVisible();
        expect(api.batchUnlockSubmissions).not.toHaveBeenCalled();

        const reload = deferred();
        api.initializeApp.mockReturnValueOnce(reload.promise);
        await user.click(screen.getByRole('button', {
          name: closeConfirmMessages.confirmCloseModalAction.defaultMessage,
        }));

        await waitFor(() => expect(api.batchUnlockSubmissions).toHaveBeenCalledTimes(1));
        expect(api.batchUnlockSubmissions).toHaveBeenCalledWith(submissionUUIDs);
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        await waitFor(() => expect(api.initializeApp).toHaveBeenCalledTimes(2));
        expect(listLoading()).toBeVisible();

        await act(async () => { reload.resolve(initializeData); });
        await waitForList();
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
    });
  });
});
