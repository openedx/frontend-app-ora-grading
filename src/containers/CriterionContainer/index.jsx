import React from 'react';
import PropTypes from 'prop-types';

import { Form } from '@openedx/paragon';

import { useRubricConfig, useSelectedSubmission } from 'data/hooks';
import { gradeStatuses } from 'data/services/lms/constants';

import InfoPopover from 'components/InfoPopover';
import RadioCriterion from './RadioCriterion';
import CriterionFeedback from './CriterionFeedback';
import ReviewCriterion from './ReviewCriterion';

/**
 * <CriterionContainer />
 */
export const CriterionContainer = ({ isGrading, orderNum }) => {
  const config = useRubricConfig().criterionConfig(orderNum);
  const { gradeStatus } = useSelectedSubmission();
  return (
    <Form.Group>
      <Form.Label className="criteria-label">
        <span className="criteria-title">{config.prompt}</span>
        <InfoPopover>
          {config.options.map((option) => (
            <div key={option.name} className="help-popover-option" data-testid="help-popover-option">
              <strong>{option.label}</strong>
              <br />
              {option.explanation}
            </div>
          ))}
        </InfoPopover>
      </Form.Label>
      <div className="rubric-criteria" data-testid="rubric-criteria">
        {isGrading || gradeStatus === gradeStatuses.graded ? (
          <RadioCriterion orderNum={orderNum} isGrading={isGrading} />
        ) : (
          <ReviewCriterion orderNum={orderNum} />
        )}
      </div>
      <CriterionFeedback orderNum={orderNum} isGrading={isGrading} />
    </Form.Group>
  );
};

CriterionContainer.propTypes = {
  isGrading: PropTypes.bool.isRequired,
  orderNum: PropTypes.number.isRequired,
};

export default CriterionContainer;
