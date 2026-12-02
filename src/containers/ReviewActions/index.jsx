import { ActionRow, Button } from '@openedx/paragon';
import { FormattedMessage } from '@openedx/frontend-base';

import { useGrading, useRequests, useSelectedSubmission } from '@src/data/hooks';

import StatusBadge from '@src/components/StatusBadge';
import StartGradingButton from './components/StartGradingButton';
import SubmissionNavigation from './components/SubmissionNavigation';
import messages from './messages';

export const ReviewActions = () => {
  const { showRubric, toggleShowRubric } = useGrading();
  const { userDisplay, gradingStatus, score } = useSelectedSubmission();
  const { isLoaded } = useRequests().fetchSubmission;
  const { pointsEarned, pointsPossible } = score;
  return (
    <div>
      <ActionRow className="review-actions">
        <span className="review-actions-username">
          <span className="lead">{userDisplay}</span>
          { gradingStatus && (
            <StatusBadge className="review-actions-status mr-3" status={gradingStatus} />
          )}
          <span className="small text-nowrap">
            {pointsPossible && (
              <FormattedMessage
                {...messages.pointsDisplay}
                values={{ pointsEarned, pointsPossible }}
              />
            )}
          </span>
        </span>
        <div className="review-actions-group">
          {isLoaded && (
            <>
              <Button variant="outline-primary mr-2" onClick={() => toggleShowRubric()}>
                <FormattedMessage {...(showRubric ? messages.hideRubric : messages.showRubric)} />
              </Button>
              <StartGradingButton />
            </>
          )}
          <SubmissionNavigation />
        </div>
      </ActionRow>
    </div>
  );
};

export default ReviewActions;
