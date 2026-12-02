import { helpWidgetId } from '@openedx/frontend-base';

import { oraGradingRole } from '@src/constants';
import slots from '@src/slots';

describe('slots', () => {
  it('only adds the help button to the header', () => {
    expect(slots).toHaveLength(1);
    const [help] = slots;
    expect(help.slotId).toBe('org.openedx.frontend.slot.header.secondaryLinks.v1');
    expect(help).toHaveProperty('id', helpWidgetId);
  });

  it('only shows the help button on ORA grading routes', () => {
    const [help] = slots;
    expect(help.condition).toEqual({ active: [oraGradingRole] });
  });
});
