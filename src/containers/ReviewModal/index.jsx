import { FullscreenModal, Truncate, useMediaQuery } from '@openedx/paragon';

import LoadingMessage from '@src/components/LoadingMessage';
import ReviewActions from '@src/containers/ReviewActions';
import ReviewContent from './ReviewContent';
import CloseReviewConfirmModal from './components/CloseReviewConfirmModal';
import messages from './messages';

import * as hooks from './hooks';

/**
 * <ReviewModal />
 */
export const ReviewModal = () => {
  const {
    isLoading,
    title,
    onClose,
    isOpen,
    closeConfirmModalProps,
  } = hooks.rendererHooks();

  const isMobile = useMediaQuery({ query: '(max-width: 768px)' });

  return (
    <FullscreenModal
      title={isMobile ? <Truncate lines={3}>{title}</Truncate> : title}
      isOpen={isOpen}
      beforeBodyNode={<ReviewActions />}
      onClose={onClose}
      className="review-modal"
      modalBodyClassName="review-modal-body"
    >
      {isOpen && <ReviewContent />}
      {/* even if the modal is closed, in case we want to add transitions later */}
      {isLoading && <LoadingMessage message={messages.loadingResponse} />}
      <CloseReviewConfirmModal {...closeConfirmModalProps} />
    </FullscreenModal>
  );
};

export default ReviewModal;
