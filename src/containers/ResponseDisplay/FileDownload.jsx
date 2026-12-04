import { FormattedMessage } from '@openedx/frontend-base';

import {
  StatefulButton,
  Icon,
} from '@openedx/paragon';
import {
  Check,
  Download,
  Refresh,
  SpinnerSimple,
} from '@openedx/paragon/icons';

import { useGrading, useRequests } from '@src/data/hooks';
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
        default: <Icon src={Download} />,
        pending: <Icon src={SpinnerSimple} className="icon-spin" />,
        complete: <Icon src={Check} />,
        failed: <Icon src={Refresh} />,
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
