import React from 'react';

import { useIntl } from '@edx/frontend-platform/i18n';

import { rendererHooks } from './hooks';

import ReviewError from '../ReviewError';

/**
 * <SubmitErrors />
 */
export const SubmitErrors = () => {
  const intl = useIntl();
  const {
    show,
    reviewActions,
    headingMessage,
    content,
  } = rendererHooks({ intl });
  if (!show) { return null; }
  return (
    <ReviewError
      actions={reviewActions}
      headingMessage={headingMessage}
    >
      {content}
    </ReviewError>
  );
};

export default SubmitErrors;
