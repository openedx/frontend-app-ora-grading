import { Card, StatefulButton } from '@openedx/paragon';
import { useIntl } from '@openedx/frontend-base';

import CriterionContainer from '@src/containers/CriterionContainer';
import RubricFeedback from './RubricFeedback';

import * as hooks from './hooks';
import messages from './messages';

const { ButtonStates } = hooks;

/**
 * <Rubric />
 */
export const Rubric = () => {
  const intl = useIntl();
  const {
    criteria,
    showFooter,
    buttonProps,
  } = hooks.rendererHooks();
  return (
    <Card className="grading-rubric-card">
      <Card.Section className="grading-rubric-body">
        <h3>{intl.formatMessage(messages.rubric)}</h3>
        <hr className="m-2.5" />
        {criteria.map(({ key, ...props }) => <CriterionContainer key={key} {...props} />)}
        <hr />
        <RubricFeedback />
      </Card.Section>
      {showFooter && (
        <div className="grading-rubric-footer">
          <StatefulButton
            {...buttonProps}
            labels={{
              [ButtonStates.default]: intl.formatMessage(messages.submitGrade),
              [ButtonStates.pending]: intl.formatMessage(messages.submittingGrade),
              [ButtonStates.complete]: intl.formatMessage(messages.gradeSubmitted),
            }}
          />
        </div>
      )}
    </Card>
  );
};

export default Rubric;
