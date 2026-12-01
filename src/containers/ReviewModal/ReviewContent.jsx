import React from 'react';

import { Col, Row } from '@openedx/paragon';

import { useGrading, useRequests } from 'data/hooks';

import ResponseDisplay from 'containers/ResponseDisplay';
import Rubric from 'containers/Rubric';
import ReviewErrors from './ReviewErrors';

/**
 * <ReviewContent />
 */
export const ReviewContent = () => {
  const { showRubric } = useGrading();
  const { isLoaded, hasError: isFailed } = useRequests().fetchSubmission;
  return (isLoaded || isFailed) && (
    <div className="content-block">
      <div className="content-wrapper">
        <ReviewErrors />
        {isLoaded && (
        <Row className="flex-nowrap m-0">
          <Col className="p-0">
            <ResponseDisplay />
          </Col>
          {showRubric && <Rubric />}
        </Row>
        )}
      </div>
    </div>
  );
};

export default ReviewContent;
