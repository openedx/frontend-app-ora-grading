import { resolveRouteByRole } from '@openedx/frontend-base';

import urls from '@src/data/services/lms/urls';
import { instructorDashboardRole, openResponsesUrl } from './links';

jest.mock('@openedx/frontend-base', () => ({
  ...jest.requireActual('@openedx/frontend-base'),
  resolveRouteByRole: jest.fn(),
}));

jest.mock('@src/data/services/lms/urls', () => ({
  openResponse: jest.fn((courseId) => `legacyOpenResponse(${courseId})`),
}));

const courseId = 'course-v1:edX+DemoX+Demo_Course';

describe('openResponsesUrl', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('uses the Instructor Dashboard open responses tab when the site has its route', () => {
    resolveRouteByRole.mockReturnValue({ url: `/instructor-dashboard/${courseId}`, isInternal: true });
    expect(openResponsesUrl(courseId)).toEqual(`/instructor-dashboard/${courseId}/open_responses`);
    expect(resolveRouteByRole).toHaveBeenCalledWith(instructorDashboardRole, { courseId });
    expect(urls.openResponse).not.toHaveBeenCalled();
  });

  it('falls back to the legacy dashboard when the route is external', () => {
    resolveRouteByRole.mockReturnValue({ url: 'https://example.com/instructor', isInternal: false });
    expect(openResponsesUrl(courseId)).toEqual(`legacyOpenResponse(${courseId})`);
  });

  it('falls back to the legacy dashboard when no route provides the role', () => {
    resolveRouteByRole.mockReturnValue(null);
    expect(openResponsesUrl(courseId)).toEqual(`legacyOpenResponse(${courseId})`);
  });

  it('does not resolve the route without a course ID', () => {
    expect(openResponsesUrl('')).toEqual('legacyOpenResponse()');
    expect(resolveRouteByRole).not.toHaveBeenCalled();
  });
});
