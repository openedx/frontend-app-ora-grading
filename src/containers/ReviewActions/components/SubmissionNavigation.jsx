import React from 'react';

import { Icon, IconButton } from '@openedx/paragon';
import { ChevronLeft, ChevronRight } from '@openedx/paragon/icons';
import { FormattedMessage, useIntl } from '@edx/frontend-platform/i18n';

import { useGrading, useNavigation } from 'data/hooks';
import messages from './messages';

/**
 * <SubmissionNavigation />
 */
export const SubmissionNavigation = () => {
  const intl = useIntl();
  const { next, prev } = useGrading();
  const {
    activeIndex,
    selectionLength,
    hasNext,
    hasPrev,
    allowNavigation,
  } = useNavigation();
  return (
    <span className="submission-navigation">
      <IconButton
        className="ml-1"
        size="inline"
        disabled={!hasPrev || !allowNavigation}
        alt={intl.formatMessage(messages.loadPrevious)}
        src={ChevronLeft}
        iconAs={Icon}
        onClick={() => prev()}
      />
      <span className="ml-1">
        <FormattedMessage
          {...messages.navigationLabel}
          values={{ current: activeIndex + 1, total: selectionLength }}
        />
      </span>
      <IconButton
        className="ml-1"
        size="inline"
        disabled={!hasNext || !allowNavigation}
        alt={intl.formatMessage(messages.loadNext)}
        src={ChevronRight}
        iconAs={Icon}
        onClick={() => next()}
      />
    </span>
  );
};

export default SubmissionNavigation;
