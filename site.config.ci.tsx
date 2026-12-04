import {
  EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp,
} from '@openedx/frontend-base';

import { oraGradingApp } from './src';

const siteConfig: SiteConfig = {
  siteId: 'ora-grading-ci',
  siteName: 'ORA Grading CI',
  baseUrl: 'http://localhost:1993',
  lmsBaseUrl: 'http://localhost:8000',
  loginUrl: 'http://localhost:8000/login',
  logoutUrl: 'http://localhost:8000/logout',

  environment: EnvironmentTypes.PRODUCTION,
  apps: [
    shellApp,
    headerApp,
    footerApp,
    oraGradingApp,
  ],

  accessTokenCookieName: 'edx-jwt-cookie-header-payload',
};

export default siteConfig;
