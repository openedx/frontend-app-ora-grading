import PropTypes from 'prop-types';

import { useIntl } from '@openedx/frontend-base';

import ConfirmModal from '@src/components/ConfirmModal';
import messages from './messages';

export const StopGradingConfirmModal = ({
  isOpen,
  isOverride,
  onCancel,
  onConfirm,
}) => {
  const intl = useIntl();
  return (
    <ConfirmModal
      title={intl.formatMessage(isOverride
        ? messages.confirmStopOverrideTitle
        : messages.confirmStopGradingTitle)}
      content={intl.formatMessage(messages.confirmStopWarning)}
      cancelText={intl.formatMessage(messages.goBack)}
      confirmText={intl.formatMessage(isOverride
        ? messages.confirmStopOverrideAction
        : messages.confirmStopGradingAction)}
      onCancel={onCancel}
      onConfirm={onConfirm}
      isOpen={isOpen}
    />
  );
};
StopGradingConfirmModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  isOverride: PropTypes.bool.isRequired,
  onCancel: PropTypes.func.isRequired,
  onConfirm: PropTypes.func.isRequired,
};

export default StopGradingConfirmModal;
