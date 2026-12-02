import { helpButtonSlotOperation, SlotOperation } from '@openedx/frontend-base';

import { appId, oraGradingRole } from '@src/constants';

const slots: SlotOperation[] = [
  helpButtonSlotOperation({ appId, role: oraGradingRole }),
];

export default slots;
