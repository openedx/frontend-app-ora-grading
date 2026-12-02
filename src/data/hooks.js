import { useMemo } from 'react';
import { useIsFetching, useIsMutating, useQuery } from '@tanstack/react-query';

import api from '@src/data/services/lms/api';

import { useGrading } from './GradingContext';
import { useLocationId } from './LocationIdContext';
import { mutationKeys, queryKeys } from './queryKeys';
import { oraQueryOptions } from './queryOptions';
import * as app from './derive/app';
import * as grading from './derive/grading';
import * as submissions from './derive/submissions';
import * as validation from './derive/validation';

export { useGrading } from './GradingContext';

/*************************************************
 * Queries
 *************************************************/

/**
 * The initialize query: { oraMetadata, courseMetadata, submissions }.
 * Fetched once; refetched only explicitly (refetch(), or after closing the review).
 */
export const useInitializeQuery = () => {
  const locationId = useLocationId();
  return useQuery({
    ...oraQueryOptions,
    queryKey: queryKeys.initialize(locationId),
    queryFn: () => api.initializeApp(locationId),
  });
};

/*************************************************
 * Initialize data
 *************************************************/

export const useCourseMetadata = () => {
  const { data } = useInitializeQuery();
  const courseMetadata = data?.courseMetadata ?? app.defaults.courseMetadata;
  return {
    courseMetadata,
    courseId: app.courseId(courseMetadata),
  };
};

export const useOraMetadata = () => {
  const { data } = useInitializeQuery();
  const oraMetadata = data?.oraMetadata ?? app.defaults.oraMetadata;
  // Kept stable, so consumers can memoize on it.
  const prompts = useMemo(() => app.ora.prompts(oraMetadata), [oraMetadata]);
  return {
    oraMetadata,
    name: app.ora.name(oraMetadata),
    prompts,
    fileUploadResponseConfig: app.ora.fileUploadResponseConfig(oraMetadata),
    isIndividual: app.ora.isIndividual(oraMetadata),
    isTeam: app.ora.isTeam(oraMetadata),
  };
};

export const useRubricConfig = () => {
  const { oraMetadata } = useOraMetadata();
  const config = app.rubric.config(oraMetadata);
  return {
    config,
    feedbackConfig: app.rubric.feedbackConfig(config),
    feedbackPrompt: app.rubric.feedbackPrompt(config),
    criteriaIndices: app.rubric.criteriaIndices(config),
    criterionConfig: (orderNum) => app.rubric.criterionConfig(config, orderNum),
    criterionFeedbackConfig: (orderNum) => app.rubric.criterionFeedbackConfig(config, orderNum),
  };
};

export const useSubmissionsList = () => {
  const { data } = useInitializeQuery();
  const allSubmissions = data?.submissions ?? app.defaults.submissions;
  const listData = useMemo(() => submissions.listData(allSubmissions), [allSubmissions]);
  return {
    allSubmissions,
    listData,
    isEmptySubmissionData: submissions.isEmptySubmissionData(listData),
  };
};

/*************************************************
 * Selected submission
 *************************************************/

export const useSelectedSubmission = () => {
  const { selectedSubmissionUUID, gradingData: allGradingData, submissionQuery } = useGrading();
  const { allSubmissions } = useSubmissionsList();
  const { isIndividual } = useOraMetadata();

  const submission = submissionQuery.data;
  const gradeStatus = submission?.gradeStatus;
  const lockStatus = submission?.lockStatus;
  const gradingStatus = grading.gradingStatusTransform({ gradeStatus, lockStatus });
  const isGrading = grading.isGrading(gradingStatus);

  const listEntry = allSubmissions[selectedSubmissionUUID];
  const staticData = listEntry ? grading.staticData(listEntry) : {};
  const { username, teamName } = staticData;

  const gradeData = submission?.gradeData;
  const gradingData = allGradingData[selectedSubmissionUUID];
  const criteriaGradeData = grading.criteriaGradeData({ isGrading, gradeData, gradingData });

  return {
    submissionUUID: selectedSubmissionUUID,
    submission,
    gradeStatus,
    lockStatus,
    response: submission?.response,
    gradingStatus,
    isGrading,
    staticData,
    username,
    teamName,
    userDisplay: grading.userDisplay({ isIndividual, username, teamName }),
    gradeData,
    gradingData,
    criteriaGradeData,
    score: grading.score(gradeData),
    overallFeedback: grading.overallFeedback({ isGrading, gradeData, gradingData }),
    criterionGradeData: (orderNum) => grading.criterionGradeData(criteriaGradeData, orderNum),
    criterionSelectedOption: (orderNum) => (
      grading.criterionSelectedOption(criteriaGradeData, orderNum)
    ),
    criterionFeedback: (orderNum) => grading.criterionFeedback(criteriaGradeData, orderNum),
  };
};

/**
 * Validation state for the selected submission's draft. With no draft, nothing is flagged.
 */
export const useValidation = () => {
  const { selectedSubmissionUUID, gradingData: allGradingData } = useGrading();
  const { config } = useRubricConfig();
  // Tolerate a missing rubric config on every path.
  const rubricConfig = config ?? { criteria: [] };
  const gradingData = allGradingData[selectedSubmissionUUID];
  const show = validation.show(gradingData);
  const criteriaValidation = validation.criteria(gradingData, rubricConfig);
  // A criterion the config does not have is never invalid.
  const criterion = (orderNum) => validation.criterion(criteriaValidation, orderNum)
    ?? { feedback: true, selectedOption: true };
  return {
    show,
    overallFeedbackIsInvalid: validation.overallFeedbackIsInvalid(
      show,
      validation.overallFeedback(gradingData, rubricConfig),
    ),
    criterionFeedbackIsInvalid: (orderNum) => (
      show && validation.criterionFeedbackIsInvalid(show, criterion(orderNum))
    ),
    criterionSelectedOptionIsInvalid: (orderNum) => (
      show && validation.criterionSelectedOptionIsInvalid(show, criterion(orderNum))
    ),
  };
};

/*************************************************
 * Requests and navigation
 *************************************************/

/**
 * True iff nothing (no query, no mutation) is in flight.
 */
export const useAllowNavigation = () => {
  const locationId = useLocationId();
  const fetching = useIsFetching({ queryKey: queryKeys.base(locationId) });
  const mutating = useIsMutating({ mutationKey: mutationKeys.base(locationId) });
  return fetching + mutating === 0;
};

export const useNavigation = () => {
  const { selection, activeIndex } = useGrading();
  const allowNavigation = useAllowNavigation();
  return {
    activeIndex,
    selectionLength: grading.selectionLength(selection),
    hasNext: grading.hasNext(selection, activeIndex),
    hasPrev: grading.hasPrev(activeIndex),
    allowNavigation,
  };
};

/**
 * Normalizes a query result: loaded/failed only count once it is no longer fetching, so a
 * refetch shows as loading again.
 */
const queryRequestState = (query, refetch) => {
  const isLoaded = query.isSuccess && !query.isFetching;
  const hasError = query.isError && !query.isFetching;
  return {
    isLoaded,
    hasError,
    isFetching: query.isFetching,
    error: hasError ? query.error : null,
    errorStatus: hasError ? query.error?.response?.status : undefined,
    refetch,
  };
};

/**
 * Status of every request the app makes:
 *   initialize, fetchSubmission (queries):
 *     { isLoaded, hasError, isFetching, error, errorStatus, refetch }
 *   setLock, submitGrade, batchUnlock, downloadFiles (mutations):
 *     { status, isIdle, isPending, isSuccess, isError, error, errorStatus, data, reset }
 */
export const useRequests = () => {
  const initializeQuery = useInitializeQuery();
  const { submissionQuery, reloadSubmission, requests } = useGrading();
  return {
    initialize: queryRequestState(initializeQuery, initializeQuery.refetch),
    fetchSubmission: queryRequestState(submissionQuery, reloadSubmission),
    ...requests,
  };
};
