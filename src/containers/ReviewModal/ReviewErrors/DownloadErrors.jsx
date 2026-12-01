import React from 'react';

import { FormattedMessage } from '@edx/frontend-platform/i18n';

import { useGrading, useRequests } from 'data/hooks';

import messages from './messages';

import ReviewError from './ReviewError';

/**
 * <DownloadErrors />
 */
export const DownloadErrors = () => {
  const { downloadFiles } = useGrading();
  const { isError: isFailed, error, reset } = useRequests().downloadFiles;
  if (!isFailed) { return null; }
  const files = error?.files || [];
  return (
    <ReviewError
      key="downloadFailed"
      headingMessage={messages.downloadFailedHeading}
      actions={{
        cancel: { onClick: () => reset(), message: messages.dismiss },
        confirm: { onClick: () => downloadFiles(), message: messages.retryDownload },
      }}
    >
      <FormattedMessage {...messages.downloadFailedContent} />
      <br />
      <FormattedMessage {...messages.failedFiles} />
      <ul>
        {files.map(filename => (
          <li key={filename}>{filename}</li>
        ))}
      </ul>
    </ReviewError>
  );
};

export default DownloadErrors;
