import { Form } from '@openedx/paragon';
import { FormattedMessage, useIntl } from '@openedx/frontend-base';

import { feedbackRequirement } from '@src/data/services/lms/constants';
import {
  useGrading,
  useRubricConfig,
  useSelectedSubmission,
  useValidation,
} from '@src/data/hooks';
import InfoPopover from '@src/components/InfoPopover';

import messages from './messages';

/**
 * <RubricFeedback />
 */
export const RubricFeedback = () => {
  const intl = useIntl();
  const { isGrading, overallFeedback: value } = useSelectedSubmission();
  const { feedbackConfig: config, feedbackPrompt } = useRubricConfig();
  const { overallFeedbackIsInvalid: isInvalid } = useValidation();
  const { setRubricFeedback: setValue } = useGrading();

  const onChange = (event) => {
    setValue(event.target.value);
  };

  const inputLabel = intl.formatMessage(
    isGrading ? messages.addComments : messages.comments,
  );

  if (config === feedbackRequirement.disabled) {
    return null;
  }

  return (
    <Form.Group>
      <Form.Label className="criteria-label">
        <span className="criteria-title">
          <FormattedMessage {...messages.overallComments} />
        </span>
        <InfoPopover>
          <div>{feedbackPrompt}</div>
        </InfoPopover>
      </Form.Label>
      <Form.Control
        as="textarea"
        className="rubric-feedback feedback-input"
        floatingLabel={inputLabel}
        value={value}
        onChange={onChange}
        disabled={!isGrading}
      />
      {isInvalid && (
        <Form.Control.Feedback type="invalid" className="feedback-error-msg">
          <FormattedMessage {...messages.overallFeedbackError} />
        </Form.Control.Feedback>
      )}
    </Form.Group>
  );
};

export default RubricFeedback;
