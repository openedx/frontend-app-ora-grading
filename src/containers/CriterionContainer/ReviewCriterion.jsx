import React from 'react';
import PropTypes from 'prop-types';

import { Form, FormControlFeedback } from '@openedx/paragon';
import { FormattedMessage } from '@edx/frontend-platform/i18n';

import { useRubricConfig } from 'data/hooks';
import messages from './messages';

/**
 * <ReviewCriterion />
 */
export const ReviewCriterion = ({ orderNum }) => {
  const config = useRubricConfig().criterionConfig(orderNum);
  return (
    <div className="review-criterion">
      {config.options.map((option) => (
        <div key={option.name} className="criteria-option" data-testid="criteria-option">
          <div>
            <Form.Label className="option-label" data-testid="option-label">{option.label}</Form.Label>
            <FormControlFeedback className="option-points" data-testid="option-points">
              <FormattedMessage {...messages.optionPoints} values={{ points: option.points }} />
            </FormControlFeedback>
          </div>
        </div>
      ))}
    </div>
  );
};

ReviewCriterion.propTypes = {
  orderNum: PropTypes.number.isRequired,
};

export default ReviewCriterion;
