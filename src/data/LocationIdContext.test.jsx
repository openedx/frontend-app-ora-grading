import { renderHook } from '@testing-library/react';

import { LocationIdProvider, useLocationId } from './LocationIdContext';

describe('LocationIdContext', () => {
  it('useLocationId returns the provided location', () => {
    const wrapper = ({ children }) => (
      <LocationIdProvider value="test-location-id">{children}</LocationIdProvider>
    );
    const { result } = renderHook(() => useLocationId(), { wrapper });
    expect(result.current).toEqual('test-location-id');
  });

  it('useLocationId throws outside of a LocationIdProvider', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useLocationId())).toThrow(/LocationIdProvider/);
    console.error.mockRestore();
  });
});
