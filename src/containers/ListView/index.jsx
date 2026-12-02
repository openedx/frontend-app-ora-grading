import { Container, Spinner } from '@openedx/paragon';
import { FormattedMessage } from '@openedx/frontend-base';

import { useCourseMetadata, useRequests, useSubmissionsList } from '@src/data/hooks';

import ReviewModal from '@src/containers/ReviewModal';

import ListError from './ListError';
import ListViewBreadcrumb from './ListViewBreadcrumb';
import SubmissionsTable from './SubmissionsTable';
import EmptySubmission from './EmptySubmission';
import messages from './messages';

/**
 * <ListView />
 */
export const ListView = () => {
  const { isLoaded, hasError } = useRequests().initialize;
  const { courseId } = useCourseMetadata();
  const { isEmptySubmissionData } = useSubmissionsList();
  return (
    <Container className="py-4">
      {isLoaded
      && (isEmptySubmissionData ? (
        <EmptySubmission courseId={courseId} />
      ) : (
        <>
          <ListViewBreadcrumb />
          <SubmissionsTable />
        </>
      ))}
      {hasError && <ListError />}
      {!isLoaded && !hasError && (
        <div className="w-100 h-100 text-center">
          <Spinner animation="border" variant="primary" />
          <h4>
            <FormattedMessage {...messages.loadingResponses} />
          </h4>
        </div>
      )}
      <ReviewModal />
    </Container>
  );
};

export default ListView;
