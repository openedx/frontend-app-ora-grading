import React from 'react';

import { StrictDict } from 'utils';
import { useGrading, useOraMetadata, useRequests } from 'data/hooks';

export const state = StrictDict({
  showConfirmCloseReviewGrade: (val) => React.useState(val),
});

export const rendererHooks = () => {
  const [show, setShow] = state.showConfirmCloseReviewGrade(false);

  const { closeReview, hasGradingProgress, showReview: isOpen } = useGrading();
  const { isLoaded, errorStatus } = useRequests().fetchSubmission;
  const { name: oraName } = useOraMetadata();

  const onClose = () => {
    if (hasGradingProgress) {
      setShow(true);
    } else {
      closeReview();
    }
  };

  return {
    onClose,
    isLoading: !(errorStatus || isLoaded),
    title: oraName,
    isOpen,
    closeConfirmModalProps: {
      isOpen: show,
      onCancel: () => setShow(false),
      onConfirm: () => {
        setShow(false);
        closeReview();
      },
    },
  };
};
