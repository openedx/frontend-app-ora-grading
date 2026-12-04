import React from 'react';

import { StrictDict } from '@src/utils';
import { useGrading, useOraMetadata, useRequests } from '@src/data/hooks';

export const state = StrictDict({
  showConfirmCloseReviewGrade: (val) => React.useState(val), // eslint-disable-line react-hooks/rules-of-hooks
});

export const rendererHooks = () => {
  const [show, setShow] = state.showConfirmCloseReviewGrade(false);

  const { closeReview, hasGradingProgress, showReview: isOpen } = useGrading(); // eslint-disable-line react-hooks/rules-of-hooks
  const { isLoaded, errorStatus } = useRequests().fetchSubmission; // eslint-disable-line react-hooks/rules-of-hooks
  const { name: oraName } = useOraMetadata(); // eslint-disable-line react-hooks/rules-of-hooks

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
