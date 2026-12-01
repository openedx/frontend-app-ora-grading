import React from 'react';
import PropTypes from 'prop-types';

import { Form } from '@openedx/paragon';
import { useIntl } from '@edx/frontend-platform/i18n';

import { feedbackRequirement } from 'data/services/lms/constants';
import {
  useGrading,
  useRubricConfig,
  useSelectedSubmission,
  useValidation,
} from 'data/hooks';
import messages from './messages';

/**
 * <CriterionFeedback />
 */
export const CriterionFeedback = ({
  orderNum,
  isGrading,
}) => {
  const intl = useIntl();
  const config = useRubricConfig().criterionFeedbackConfig(orderNum);
  const value = useSelectedSubmission().criterionFeedback(orderNum);
  const isInvalid = useValidation().criterionFeedbackIsInvalid(orderNum);
  const { setCriterionFeedback: setValue } = useGrading();

  const onChange = (event) => {
    setValue({
      value: event.target.value,
      orderNum,
    });
  };

  const translate = (msg) => intl.formatMessage(msg);

  const getCommentMessage = () => {
    let commentMessage = translate(isGrading ? messages.addComments : messages.comments);
    if (config === feedbackRequirement.optional) {
      commentMessage += ` ${translate(messages.optional)}`;
    }
    return commentMessage;
  };

  if (config === feedbackRequirement.disabled) {
    return null;
  }

  return (
    <Form.Group isInvalid={isInvalid}>
      <Form.Control
        as="textarea"
        className="criterion-feedback feedback-input"
        data-testid="criterion-feedback-input"
        floatingLabel={getCommentMessage()}
        value={value}
        onChange={onChange}
        disabled={!isGrading}
      />
      {isInvalid && (
        <Form.Control.Feedback type="invalid" className="feedback-error-msg" data-testid="criterion-feedback-error-msg">
          {translate(messages.criterionFeedbackError)}
        </Form.Control.Feedback>
      )}
    </Form.Group>
  );
};

CriterionFeedback.propTypes = {
  orderNum: PropTypes.number.isRequired,
  isGrading: PropTypes.bool.isRequired,
};

export default CriterionFeedback;
