import { authenticatedLoader, RoleRouteObject } from '@openedx/frontend-base';

import { oraGradingRole } from '@src/constants';

// The lazy import stays relative: tsc-alias takes the chunk name in the webpack comment for the
// module path, so an `@src` specifier there would survive into the published build unresolved.
const routes: RoleRouteObject[] = [
  {
    id: 'org.openedx.frontend.route.oraGrading.main',
    // The LMS and edx-ora2 link to `${ORA_GRADING_MICROFRONTEND_URL}/<usage key>`, so this path is fixed.
    path: 'ora-grading/:locationId',
    loader: authenticatedLoader,
    handle: {
      roles: [oraGradingRole],
    },
    async lazy() {
      const module = await import(/* webpackChunkName: "ora-grading-main" */ './Main');
      return { Component: module.default };
    },
  },
];

export default routes;
