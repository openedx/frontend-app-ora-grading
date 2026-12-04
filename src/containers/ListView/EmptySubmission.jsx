import PropTypes from 'prop-types';

import { FormattedMessage, getLinkProps } from '@openedx/frontend-base';
import { Hyperlink, Button } from '@openedx/paragon';

import { openResponsesUrl } from '@src/data/links';
import emptyStateSVG from './assets/empty-state.svg';
import messages from './messages';

const EmptySubmission = ({ courseId }) => (
  <div className="empty-submission">
    <img src={emptyStateSVG} alt="empty state" />
    <h3>
      <FormattedMessage {...messages.noResultsFoundTitle} />
    </h3>
    <p>
      <FormattedMessage {...messages.noResultsFoundBody} />
    </p>
    <Hyperlink className="py-4" {...getLinkProps(openResponsesUrl(courseId))}>
      <Button variant="outline-primary">
        <FormattedMessage {...messages.backToResponses} />
      </Button>
    </Hyperlink>
  </div>
);

EmptySubmission.defaultProps = {
};
EmptySubmission.propTypes = {
  courseId: PropTypes.string.isRequired,
};

export default EmptySubmission;
