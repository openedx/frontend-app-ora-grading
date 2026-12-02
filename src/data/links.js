import { resolveRouteByRole } from '@openedx/frontend-base';

import urls from '@src/data/services/lms/urls';

export const instructorDashboardRole = 'org.openedx.frontend.role.instructorDashboard';

// The Instructor Dashboard's open responses tab if the site has the app, the legacy dashboard if not.
// An external route's URL comes back as configured, with no course in it, so only an in-site route is used.
export const openResponsesUrl = (courseId) => {
  // resolveRouteByRole throws on a missing param.
  const route = courseId ? resolveRouteByRole(instructorDashboardRole, { courseId }) : null;
  // `open_responses` is a tab ID of the Instructor Dashboard (its src/dashboardConfig/configs.tsx), not a role.
  return route?.isInternal ? `${route.url}/open_responses` : urls.openResponse(courseId);
};
