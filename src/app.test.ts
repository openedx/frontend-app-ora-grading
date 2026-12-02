import {
  addAppConfigs, authenticatedLoader, getAppConfig, mergeSiteConfig,
} from '@openedx/frontend-base';

import app from '@src/app';
import { appId, oraGradingRole } from '@src/constants';
import { oraGradingApp, oraGradingRoutes } from '@src/index';
import routes from '@src/routes';
import slots from '@src/slots';

describe('oraGradingApp', () => {
  it('declares the ORA grading appId, routes, and slots', () => {
    expect(app.appId).toBe('org.openedx.frontend.app.oraGrading');
    expect(app.appId).toBe(appId);
    expect(app.routes).toBe(routes);
    expect(app.slots).toBe(slots);
  });

  it('bundles a null SUPPORT_URL by default', () => {
    expect(app.defaultConfig).toEqual({ SUPPORT_URL: null });
  });

  it('leaves config to the operator', () => {
    expect(app.config).toBeUndefined();
  });

  it('is exported with its routes from the package entry', () => {
    expect(oraGradingApp).toBe(app);
    expect(oraGradingRoutes).toBe(routes);
  });
});

describe('routes', () => {
  const [main] = routes;

  it('has a single route', () => {
    expect(routes).toHaveLength(1);
  });

  it('mounts at ora-grading/:locationId, where the LMS links to it', () => {
    expect(main.id).toBe('org.openedx.frontend.route.oraGrading.main');
    expect(main.path).toBe('ora-grading/:locationId');
  });

  it('carries the ORA grading role, behind authentication', () => {
    expect(oraGradingRole).toBe('org.openedx.frontend.role.oraGrading');
    expect(main.handle?.roles).toEqual([oraGradingRole]);
    expect(main.loader).toBe(authenticatedLoader);
  });

  it('lazy-loads Main', async () => {
    await expect(main.lazy?.()).resolves.toEqual({ Component: (await import('@src/Main')).default });
  });
});

describe('config resolution', () => {
  it('resolves the bundled default when the operator sets nothing', () => {
    mergeSiteConfig({ apps: [app] });
    addAppConfigs();

    expect(getAppConfig(appId).SUPPORT_URL).toBeNull();
  });

  it('lets the operator per-app config beat the bundled default', () => {
    mergeSiteConfig({ apps: [{ ...app, config: { SUPPORT_URL: 'https://support.example.com' } }] });
    addAppConfigs();

    expect(getAppConfig(appId).SUPPORT_URL).toBe('https://support.example.com');
  });
});
