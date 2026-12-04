import { StrictDict } from '@src/utils';
import {
  useGrading,
  useOraMetadata,
  useRequests,
  useRubricConfig,
  useSelectedSubmission,
} from '@src/data/hooks';

export const ButtonStates = StrictDict({
  default: 'default',
  pending: 'pending',
  complete: 'complete',
  error: 'error',
});

export const rendererHooks = () => {
  const { criteriaIndices } = useRubricConfig(); // eslint-disable-line react-hooks/rules-of-hooks
  const { isGrading } = useSelectedSubmission(); // eslint-disable-line react-hooks/rules-of-hooks
  const { submitGrade: submitGradeRequest, setLock: setLockRequest } = useRequests(); // eslint-disable-line react-hooks/rules-of-hooks
  const { submitGrade } = useGrading(); // eslint-disable-line react-hooks/rules-of-hooks
  const { isTeam } = useOraMetadata(); // eslint-disable-line react-hooks/rules-of-hooks

  const isCompleted = submitGradeRequest.isSuccess;
  const isPending = (submitGradeRequest.isPending || setLockRequest.isPending);
  let submitButtonState;
  if (isCompleted) {
    submitButtonState = ButtonStates.complete;
  } else if (isPending) {
    submitButtonState = ButtonStates.pending;
  } else {
    submitButtonState = ButtonStates.default;
  }

  const criteria = criteriaIndices.map((index) => ({
    isGrading,
    key: index,
    orderNum: index,
  }));

  return {
    criteria,
    showFooter: isGrading || isCompleted,
    buttonProps: {
      // Team ORAs cannot be graded here: StatefulButton passes `disabled` through to the button.
      onClick: () => (isTeam ? undefined : submitGrade()),
      state: submitButtonState,
      disabledStates: [ButtonStates.pending, ButtonStates.complete],
      disabled: isTeam,
    },
  };
};
