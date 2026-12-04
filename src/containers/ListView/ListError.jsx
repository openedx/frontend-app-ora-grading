import {
  Alert,
  Button,
  Hyperlink,
} from '@openedx/paragon';
import { Info } from '@openedx/paragon/icons';
import { FormattedMessage, getLinkProps } from '@openedx/frontend-base';

import { useCourseMetadata, useRequests } from '@src/data/hooks';
import { openResponsesUrl } from '@src/data/links';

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
        <Button key="reload" onClick={() => refetch()}>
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
              <Hyperlink {...getLinkProps(openResponsesUrl(courseId))}>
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
