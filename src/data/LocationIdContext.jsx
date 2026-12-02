import { createContext, useContext } from 'react';

/**
 * The ORA location (an XBlock usage key) the app is grading.
 * @type {import('react').Context<string|null>}
 */
const LocationIdContext = createContext(/** @type {string|null} */ (null));

export const LocationIdProvider = LocationIdContext.Provider;

/**
 * @return {string} the ORA location of the current page
 */
export const useLocationId = () => {
  const locationId = useContext(LocationIdContext);
  if (locationId === null) {
    throw new Error('useLocationId must be used within a LocationIdProvider');
  }
  return locationId;
};
