import {
  createContext,
  useContext,
  useEffect,
  useReducer,
} from 'react';
import PropTypes from 'prop-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import api from '@src/data/services/lms/api';
import { ErrorStatuses } from '@src/data/constants/requests';
import { lockStatuses, oraTypes } from '@src/data/services/lms/constants';

import { useLocationId } from './LocationIdContext';
import { mutationKeys, queryKeys } from './queryKeys';
import { oraMutationOptions, oraQueryOptions } from './queryOptions';
import { actions, initialState as reducerInitialState, reducer } from './gradingReducer';
import * as download from './download';
import * as derive from './derive/grading';
import { fillGradeData } from './derive/app';
import * as validation from './derive/validation';

const GradingContext = createContext(null);

/**
 * Normalizes a mutation result into the per-request state components read.
 */
const requestState = (mutation) => ({
  status: mutation.status,
  isIdle: mutation.isIdle,
  isPending: mutation.isPending,
  isSuccess: mutation.isSuccess,
  isError: mutation.isError,
  error: mutation.error,
  errorStatus: mutation.error?.response?.status,
  data: mutation.data,
  reset: mutation.reset,
});

export const GradingProvider = ({ children, initialState = {} }) => {
  const [state, dispatch] = useReducer(
    reducer,
    initialState,
    (seed) => ({ ...reducerInitialState, ...seed }),
  );
  const queryClient = useQueryClient();
  const locationId = useLocationId();

  const {
    selection,
    activeIndex,
    showReview,
    gradingData,
  } = state;
  const selectedUUID = derive.selectedSubmissionUUID(selection, activeIndex);

  // Read lazily (not subscribed): only needed inside actions and callbacks.
  const getInitializeData = () => queryClient.getQueryData(queryKeys.initialize(locationId));
  const getRubricConfig = () => getInitializeData()?.oraMetadata?.rubricConfig;
  const patchSubmission = (submissionUUID, patch) => queryClient.setQueryData(
    queryKeys.submission(locationId, submissionUUID),
    (old) => (old ? { ...old, ...patch } : old),
  );

  // The selected submission is only fetched while the review is open. Keying on null when it
  // is closed lets the last submission be dropped (gcTime: 0), so reopening refetches it.
  const submissionKeyUUID = showReview ? selectedUUID : null;
  const submissionQuery = useQuery({
    ...oraQueryOptions,
    queryKey: queryKeys.submission(locationId, submissionKeyUUID),
    queryFn: () => api.fetchSubmission(locationId, submissionKeyUUID),
    enabled: !!submissionKeyUUID,
  });
  const submission = submissionQuery.data;

  const setLockMutation = useMutation({
    ...oraMutationOptions,
    mutationKey: mutationKeys.setLock(locationId),
    mutationFn: ({ value, submissionUUID }) => (
      value
        ? api.lockSubmission(locationId, submissionUUID)
        : api.unlockSubmission(locationId, submissionUUID)
    ),
    onSuccess: (response, { value, submissionUUID }) => {
      if (value) {
        // The submission is now in progress: the effect below shows the rubric and seeds the draft.
        patchSubmission(submissionUUID, { lockStatus: response?.lockStatus });
      } else {
        // stopGrading with no payload: drop the draft, unlock, keep the grade status
        dispatch(actions.clearGradingData({ submissionUUID }));
        patchSubmission(submissionUUID, { lockStatus: lockStatuses.unlocked });
      }
    },
    onError: (error, { submissionUUID }) => {
      // A contested lock is a 409 carrying the current lock status. With no lock status in the
      // body, leave the submission alone: a plain failure.
      const lockStatus = error?.response?.data?.lockStatus;
      if (error?.response?.status === ErrorStatuses.conflict && lockStatus) {
        patchSubmission(submissionUUID, { lockStatus });
      }
    },
  });

  const submitGradeMutation = useMutation({
    ...oraMutationOptions,
    mutationKey: mutationKeys.submitGrade(locationId),
    mutationFn: ({ submissionUUID, gradeData }) => (
      api.updateGrade(locationId, submissionUUID, gradeData)
    ),
    onSuccess: (response, { submissionUUID }) => {
      // completeGrading
      patchSubmission(submissionUUID, {
        gradeData: { ...response?.gradeData },
        gradeStatus: response?.gradeStatus,
        lockStatus: response?.lockStatus,
      });
      dispatch(actions.clearGradingData({ submissionUUID }));
    },
    onError: (error, { submissionUUID }) => {
      if (error?.response?.status === ErrorStatuses.conflict) {
        // stopGrading with the server's grade data (with no body: just unlock, as stopGrading
        // with no payload did)
        const { data } = error.response;
        patchSubmission(submissionUUID, data
          ? { gradeData: data.gradeData, gradeStatus: data.gradeStatus, lockStatus: data.lockStatus }
          : { lockStatus: lockStatuses.unlocked });
        dispatch(actions.clearGradingData({ submissionUUID }));
      }
    },
  });

  const batchUnlockMutation = useMutation({
    ...oraMutationOptions,
    mutationKey: mutationKeys.batchUnlock(locationId),
    mutationFn: (submissionUUIDs) => api.batchUnlockSubmissions(locationId, submissionUUIDs),
    onSuccess: () => {
      dispatch(actions.closeReview());
      return queryClient.invalidateQueries({ queryKey: queryKeys.initialize(locationId) });
    },
  });

  const downloadFilesMutation = useMutation({
    ...oraMutationOptions,
    mutationKey: mutationKeys.downloadFiles(locationId),
    mutationFn: ({ submissionUUID, username }) => (
      download.downloadFiles({ locationId, submissionUUID, username })
    ),
  });

  // The one place a draft is seeded: a submission in progress (fetched as such, or patched by a
  // lock response) shows the rubric and seeds its draft. Idempotent: an existing draft wins.
  // It runs after the render that first sees the submission in progress, so for that one render
  // there is no draft yet: draft edits and submitGrade are no-ops without one.
  useEffect(() => {
    if (!submission || !submissionKeyUUID) {
      return;
    }
    if (!derive.isGrading(derive.gradingStatusTransform(submission))) {
      return;
    }
    dispatch(actions.setShowRubric(true));
    const gradeData = fillGradeData(getRubricConfig(), submission.gradeData);
    if (gradeData !== submission.gradeData) {
      patchSubmission(submissionKeyUUID, { gradeData });
    }
    dispatch(actions.startGrading({ submissionUUID: submissionKeyUUID, gradeData }));
  }, [submission, submissionKeyUUID]); // eslint-disable-line react-hooks/exhaustive-deps

  const requests = {
    setLock: requestState(setLockMutation),
    submitGrade: requestState(submitGradeMutation),
    batchUnlock: requestState(batchUnlockMutation),
    downloadFiles: requestState(downloadFilesMutation),
  };

  const openReview = (submissionUUIDs) => {
    if (submissionUUIDs && submissionUUIDs.length > 0) {
      submitGradeMutation.reset();
      dispatch(actions.openReview(submissionUUIDs));
    }
  };
  const closeReview = () => batchUnlockMutation.mutate(selection);
  const next = () => {
    downloadFilesMutation.reset();
    submitGradeMutation.reset();
    dispatch(actions.next());
  };
  const prev = () => {
    downloadFilesMutation.reset();
    submitGradeMutation.reset();
    dispatch(actions.prev());
  };
  const reloadSubmission = () => {
    submitGradeMutation.reset();
    return submissionQuery.refetch();
  };
  const startGrading = () => {
    submitGradeMutation.reset();
    setLockMutation.mutate({ value: true, submissionUUID: selectedUUID });
  };
  const cancelGrading = () => {
    submitGradeMutation.reset();
    setLockMutation.mutate({ value: false, submissionUUID: selectedUUID });
  };
  const submitGrade = () => {
    const draft = gradingData[selectedUUID];
    // Team ORAs cannot be graded here (the rubric's button is disabled too).
    if (!draft || getInitializeData()?.oraMetadata?.type === oraTypes.team) {
      return;
    }
    const rubricConfig = getRubricConfig() ?? { criteria: [] };
    const isValid = validation.isValidForSubmit(
      validation.overallFeedback(draft, rubricConfig),
      validation.criteria(draft, rubricConfig),
    );
    if (isValid) {
      dispatch(actions.setShowValidation({ submissionUUID: selectedUUID, value: false }));
      submitGradeMutation.mutate({ submissionUUID: selectedUUID, gradeData: draft });
    } else {
      dispatch(actions.setShowValidation({ submissionUUID: selectedUUID, value: true }));
    }
  };
  const downloadFiles = () => {
    const username = getInitializeData()?.submissions?.[selectedUUID]?.username;
    downloadFilesMutation.mutate({ submissionUUID: selectedUUID, username });
  };

  // Not memoized: it is built from the useQuery and useMutation results, which are new objects
  // on every render, so a memo would never hit.
  const value = {
    // state
    ...state,
    selectedSubmissionUUID: selectedUUID,
    hasGradingProgress: derive.hasGradingProgress(gradingData),
    submissionQuery,
    requests,
    // actions
    openReview,
    closeReview,
    next,
    prev,
    reloadSubmission,
    startGrading,
    cancelGrading,
    submitGrade,
    downloadFiles,
    setShowRubric: (show) => dispatch(actions.setShowRubric(show)),
    toggleShowRubric: () => dispatch(actions.toggleShowRubric()),
    setRubricFeedback: (feedback) => dispatch(
      actions.setRubricFeedback({ submissionUUID: selectedUUID, value: feedback }),
    ),
    setCriterionOption: ({ orderNum, value: option }) => dispatch(
      actions.setCriterionOption({ submissionUUID: selectedUUID, orderNum, value: option }),
    ),
    setCriterionFeedback: ({ orderNum, value: feedback }) => dispatch(
      actions.setCriterionFeedback({ submissionUUID: selectedUUID, orderNum, value: feedback }),
    ),
  };

  return <GradingContext.Provider value={value}>{children}</GradingContext.Provider>;
};
GradingProvider.propTypes = {
  children: PropTypes.node.isRequired,
  initialState: PropTypes.shape({
    selection: PropTypes.arrayOf(PropTypes.string),
    activeIndex: PropTypes.number,
    showReview: PropTypes.bool,
    showRubric: PropTypes.bool,
    gradingData: PropTypes.objectOf(PropTypes.shape({})),
  }),
};

export const useGrading = () => {
  const context = useContext(GradingContext);
  if (context === null) {
    throw new Error('useGrading must be used within a GradingProvider');
  }
  return context;
};
