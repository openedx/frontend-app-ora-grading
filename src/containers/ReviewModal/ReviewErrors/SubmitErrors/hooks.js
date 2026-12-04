import { useGrading, useRequests } from '@src/data/hooks';
import { ErrorStatuses } from '@src/data/constants/requests';

import messages from './messages';
import * as module from './hooks';

export const badRequestError = ({ submitGrade }) => ({
  confirm: {
    onClick: () => submitGrade(),
    message: messages.resubmitGrade,
  },
  headingMessage: messages.gradeNotSubmittedHeading,
  contentMessage: messages.gradeNotSubmittedContent,
});

export const conflictError = () => ({
  headingMessage: messages.errorSubmittingGradeHeading,
  contentMessage: messages.errorSubmittingGradeContent,
});

export const defaultError = module.badRequestError;

export const errorProps = ({
  submitGrade,
  errorStatus,
}) => {
  const errors = {
    [ErrorStatuses.badRequest]: module.badRequestError({ submitGrade }),
    [ErrorStatuses.conflict]: module.conflictError({ submitGrade }),
    default: module.defaultError({ submitGrade }),
  };
  // TODO: Network-Log an error here for unhandled error type
  // if (errors[errorStatus] === undefined) { }
  return errors[errorStatus] || errors.default;
};

export const rendererHooks = ({ intl }) => {
  const { submitGrade } = useGrading(); // eslint-disable-line react-hooks/rules-of-hooks
  const { errorStatus, reset } = useRequests().submitGrade; // eslint-disable-line react-hooks/rules-of-hooks

  if (!errorStatus) {
    return { show: false };
  }

  const error = module.errorProps({ submitGrade, errorStatus });

  return {
    show: true,
    reviewActions: {
      cancel: {
        onClick: () => reset(),
        message: messages.dismiss,
      },
      confirm: error.confirm,
    },
    headingMessage: error.headingMessage,
    content: intl.formatMessage(error.contentMessage),
  };
};
