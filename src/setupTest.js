/* eslint-disable import/no-extraneous-dependencies */
import '@testing-library/jest-dom';

jest.mock('data/constants/app', () => ({
  locationId: () => 'fake-location-id',
}));

jest.mock('@zip.js/zip.js', () => ({}));
