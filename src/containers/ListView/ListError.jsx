import React from 'react';

import {
  Alert,
  Button,
  Hyperlink,
} from '@openedx/paragon';
import { Info } from '@openedx/paragon/icons';
import { FormattedMessage } from '@edx/frontend-platform/i18n';

import urls from 'data/services/lms/urls';
import { useCourseMetadata, useRequests } from 'data/hooks';

import messages from './messages';

/**
 * <ListError />
 */
export const ListError = () => {
  const { courseId } = useCourseMetadata();
  const { refetch } = useRequests().initialize;
  return (
    <Alert
      variant="danger"
      icon={Info}
      actions={[
        <Button onClick={() => refetch()}>
          <FormattedMessage {...messages.reloadSubmissions} />
        </Button>,
      ]}
    >
      <Alert.Heading>
        <FormattedMessage {...messages.loadErrorHeading} />
      </Alert.Heading>
      <p>
        <FormattedMessage
          {...messages.loadErrorMessage}
          values={{
            backToResponses: (
              <Hyperlink destination={urls.openResponse(courseId)}>
                <FormattedMessage {...messages.backToResponsesLowercase} />
              </Hyperlink>
            ),
          }}
        />
      </p>
    </Alert>
  );
};

export default ListError;
