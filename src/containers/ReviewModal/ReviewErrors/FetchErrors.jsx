import React from 'react';

import { FormattedMessage } from '@edx/frontend-platform/i18n';

import { useGrading, useRequests } from 'data/hooks';

import messages from './messages';

import ReviewError from './ReviewError';

/**
 * <FetchErrors />
 */
export const FetchErrors = () => {
  const { reloadSubmission } = useGrading();
  const { hasError: isFailed } = useRequests().fetchSubmission;
  return isFailed && (
    <ReviewError
      key="loadFailed"
      actions={{
        confirm: {
          onClick: () => reloadSubmission(),
          message: messages.reloadSubmission,
        },
      }}
      headingMessage={messages.loadErrorHeading}
    >
      <FormattedMessage {...messages.loadErrorMessage} />
    </ReviewError>
  );
};

export default FetchErrors;
