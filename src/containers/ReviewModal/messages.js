import { defineMessages } from '@openedx/frontend-base';
import { StrictDict } from '@src/utils';

const messages = defineMessages({
  loadingResponse: {
    id: 'ora-grading.ReviewModal.loadingResponse',
    defaultMessage: 'Loading response',
    description: 'loading text for submission response review screen',
  },
});

export default StrictDict(messages);
