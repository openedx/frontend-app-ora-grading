import { App } from '@openedx/frontend-base';
import routes from '@src/routes';
import slots from '@src/slots';
import { appId } from '@src/constants';

const app: App = {
  appId,
  routes,
  slots,
  defaultConfig: {
    SUPPORT_URL: null,
  },
};

export default app;
