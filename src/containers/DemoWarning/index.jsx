import React from 'react';

import { FormattedMessage } from '@edx/frontend-platform/i18n';
import { Alert } from '@openedx/paragon';
import { Info } from '@openedx/paragon/icons';

import { useIsEnabled } from 'data/hooks';
import messages from './messages';

/**
 * <DemoWarning />
 */
export const DemoWarning = () => {
  const hide = useIsEnabled();
  if (hide) { return null; }
  return (
    <Alert
      className="mb-0 rounded-0"
      variant="warning"
      icon={Info}
    >
      <Alert.Heading>
        <FormattedMessage {...messages.demoModeHeading} />
      </Alert.Heading>
      <p><FormattedMessage {...messages.demoModeMessage} /></p>
    </Alert>
  );
};

export default DemoWarning;
