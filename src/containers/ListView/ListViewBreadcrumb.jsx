import React from 'react';

import { ArrowBack, Launch } from '@openedx/paragon/icons';
import { Hyperlink, Icon } from '@openedx/paragon';
import { FormattedMessage } from '@edx/frontend-platform/i18n';

import { useCourseMetadata, useOraMetadata } from 'data/hooks';
import { locationId } from 'data/constants/app';
import urls from 'data/services/lms/urls';
import messages from './messages';

/**
 * <ListViewBreadcrumb />
 */
export const ListViewBreadcrumb = () => {
  const { courseId } = useCourseMetadata();
  const { name: oraName } = useOraMetadata();
  return (
    <>
      <Hyperlink className="py-4" destination={urls.openResponse(courseId)}>
        <Icon src={ArrowBack} className="d-inline-block mr-3 breadcrumb-arrow" />
        <FormattedMessage {...messages.backToResponses} />
      </Hyperlink>
      <p className="py-4">
        <span className="h3">{oraName}</span>
        <Hyperlink className="align-middle" destination={urls.ora(courseId, locationId())}>
          <Icon src={Launch} className="d-inline-block" />
        </Hyperlink>
      </p>
    </>
  );
};

export default ListViewBreadcrumb;
