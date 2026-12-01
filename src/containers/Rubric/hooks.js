import React from 'react';

import { StrictDict } from 'utils';
import {
  useGrading,
  useIsEnabled,
  useRequests,
  useRubricConfig,
  useSelectedSubmission,
} from 'data/hooks';

export const ButtonStates = StrictDict({
  default: 'default',
  pending: 'pending',
  complete: 'complete',
  error: 'error',
});

export const rendererHooks = () => {
  const [showDemoAlert, setShowDemoAlert] = React.useState(false);
  const { criteriaIndices } = useRubricConfig();
  const { isGrading } = useSelectedSubmission();
  const isEnabled = useIsEnabled();
  const { submitGrade: submitGradeRequest, setLock: setLockRequest } = useRequests();
  const { submitGrade } = useGrading();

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
      onClick: () => (
        !isEnabled
          ? setShowDemoAlert(true)
          : submitGrade()
      ),
      state: submitButtonState,
      disabledStates: [ButtonStates.pending, ButtonStates.complete],
    },
    demoAlertProps: {
      isOpen: showDemoAlert,
      onClose: () => setShowDemoAlert(false),
    },
  };
};
