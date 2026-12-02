import { FormattedMessage } from '@openedx/frontend-base';

import { useRequests } from '@src/data/hooks';
import { ErrorStatuses } from '@src/data/constants/requests';

import messages from './messages';

import ReviewError from './ReviewError';

export const errorProp = (errorStatus) => {
  if (errorStatus === ErrorStatuses.conflict) {
    return {
      heading: messages.errorLockContestedHeading,
      message: messages.errorLockContested,
    };
  }
  return {
    heading: messages.errorLockBadRequestHeading,
    message: messages.errorLockBadRequest,
  };
};

/**
 * <LockErrors />
 */
export const LockErrors = () => {
  const { isError: isFailed, errorStatus } = useRequests().setLock;
  if (!isFailed) {
    return null;
  }
  const { heading, message } = errorProp(errorStatus);
  return (
    <ReviewError
      key="lockFailed"
      headingMessage={heading}
    >
      <FormattedMessage {...message} />
    </ReviewError>
  );
};

export default LockErrors;
