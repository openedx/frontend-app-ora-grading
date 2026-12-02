import { ArrowBack, Launch } from '@openedx/paragon/icons';
import { Hyperlink, Icon } from '@openedx/paragon';
import { FormattedMessage, getLinkProps } from '@openedx/frontend-base';

import { useCourseMetadata, useOraMetadata } from '@src/data/hooks';
import { openResponsesUrl } from '@src/data/links';
import { useLocationId } from '@src/data/LocationIdContext';
import urls from '@src/data/services/lms/urls';
import messages from './messages';

/**
 * <ListViewBreadcrumb />
 */
export const ListViewBreadcrumb = () => {
  const { courseId } = useCourseMetadata();
  const { name: oraName } = useOraMetadata();
  const locationId = useLocationId();
  return (
    <>
      <Hyperlink className="py-4" {...getLinkProps(openResponsesUrl(courseId))}>
        <Icon src={ArrowBack} className="d-inline-block mr-3 breadcrumb-arrow" />
        <FormattedMessage {...messages.backToResponses} />
      </Hyperlink>
      <p className="py-4">
        <span className="h3">{oraName}</span>
        <Hyperlink className="align-middle" destination={urls.ora(courseId, locationId)}>
          <Icon src={Launch} className="d-inline-block" />
        </Hyperlink>
      </p>
    </>
  );
};

export default ListViewBreadcrumb;
