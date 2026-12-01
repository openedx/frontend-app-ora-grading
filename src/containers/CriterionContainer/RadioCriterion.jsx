import React from 'react';
import PropTypes from 'prop-types';

import { Form } from '@openedx/paragon';
import { useIntl } from '@edx/frontend-platform/i18n';

import {
  useGrading,
  useRubricConfig,
  useSelectedSubmission,
  useValidation,
} from 'data/hooks';
import messages from './messages';

/**
 * <RadioCriterion />
 */
export const RadioCriterion = ({
  orderNum,
  isGrading,
}) => {
  const intl = useIntl();
  const config = useRubricConfig().criterionConfig(orderNum);
  const data = useSelectedSubmission().criterionSelectedOption(orderNum);
  const isInvalid = useValidation().criterionSelectedOptionIsInvalid(orderNum);
  const { setCriterionOption } = useGrading();

  const onChange = (event) => {
    setCriterionOption({
      orderNum,
      value: event.target.value,
    });
  };

  return (
    <Form.RadioSet name={config.name} value={data}>
      {config.options.map((option) => (
        <Form.Radio
          className="criteria-option align-items-center"
          key={option.name}
          value={option.name}
          description={intl.formatMessage(messages.optionPoints, { points: option.points })}
          onChange={onChange}
          disabled={!isGrading}
          style={{ flexShrink: 0 }}
        >
          {option.label}
        </Form.Radio>
      ))}
      {isInvalid && (
      <Form.Control.Feedback type="invalid" className="feedback-error-msg">
        {intl.formatMessage(messages.rubricSelectedError)}
      </Form.Control.Feedback>
      )}
    </Form.RadioSet>
  );
};

RadioCriterion.propTypes = {
  orderNum: PropTypes.number.isRequired,
  isGrading: PropTypes.bool.isRequired,
};

export default RadioCriterion;
