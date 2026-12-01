import React from 'react';
import { FormattedMessage } from '@edx/frontend-platform/i18n';

import {
  StatefulButton,
  Icon,
} from '@openedx/paragon';

import { useGrading, useRequests } from 'data/hooks';
import messages from './messages';

export const statusMapping = {
  idle: 'default',
  pending: 'pending',
  success: 'completed',
  error: 'failed',
};
/**
 * <FileDownload />
 */
export const FileDownload = () => {
  const { status } = useRequests().downloadFiles;
  const { downloadFiles } = useGrading();
  return (
    <StatefulButton
      state={statusMapping[status]}
      onClick={() => downloadFiles()}
      icons={{
        default: <Icon className="fa fa-download" />,
        pending: <Icon className="fa fa-spinner fa-spin" />,
        complete: <Icon className="fa fa-check" />,
        failed: <Icon className="fa fa-refresh" />,
      }}
      labels={{
        default: <FormattedMessage {...messages.downloadFiles} />,
        pending: <FormattedMessage {...messages.downloading} />,
        complete: <FormattedMessage {...messages.downloaded} />,
        failed: <FormattedMessage {...messages.retryDownload} />,
      }}
      disabledStates={['pending', 'complete']}
    />
  );
};

export default FileDownload;
