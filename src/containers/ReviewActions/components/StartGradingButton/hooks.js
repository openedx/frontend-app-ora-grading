import React from 'react';

import { Cancel, Highlight } from '@openedx/paragon/icons';

import { useGrading, useRequests, useSelectedSubmission } from '@src/data/hooks';
import { gradingStatuses as statuses } from '@src/data/services/lms/constants';
import { StrictDict } from '@src/utils';
import * as module from './hooks';

import messages from './messages';

export const buttonConfig = {
  [statuses.ungraded]: {
    label: messages.startGrading,
    iconAfter: Highlight,
  },
  [statuses.graded]: {
    label: messages.overrideGrade,
    iconAfter: Highlight,
  },
  [statuses.inProgress]: {
    label: messages.stopGrading,
    iconAfter: Cancel,
  },
};

export const state = StrictDict({
  showConfirmStopGrading: (val) => React.useState(val), // eslint-disable-line react-hooks/rules-of-hooks
  showConfirmOverrideGrade: (val) => React.useState(val), // eslint-disable-line react-hooks/rules-of-hooks
});

export const buttonArgs = ({
  intl,
  startGrading,
  overrideGradeState,
  stopGradingState,
  gradingStatus,
  isPending,
}) => ({
  iconAfter: module.buttonConfig[gradingStatus].iconAfter,
  children: intl.formatMessage(module.buttonConfig[gradingStatus].label),
  disabled: isPending,
  onClick: () => {
    if (gradingStatus === statuses.inProgress) {
      stopGradingState.setShow(true);
    } else if (gradingStatus === statuses.graded) {
      overrideGradeState.setShow(true);
    } else {
      startGrading();
    }
  },
});

export const overrideGradeArgs = ({
  startGrading,
  overrideGradeState: { show, setShow },
}) => ({
  isOpen: show,
  onCancel: () => setShow(false),
  onConfirm: () => {
    setShow(false);
    startGrading();
  },
});

export const stopGradingArgs = ({
  cancelGrading,
  isGraded,
  stopGradingState: { show, setShow },
}) => ({
  isOpen: show,
  onCancel: () => setShow(false),
  onConfirm: () => {
    setShow(false);
    cancelGrading();
  },
  isOverride: isGraded,
});

export const buttonHooks = ({ intl }) => {
  const showState = {
    stopGrading: state.showConfirmStopGrading(false),
    overrideGrade: state.showConfirmOverrideGrade(false),
  };
  const overrideGradeState = {
    show: showState.overrideGrade[0],
    setShow: showState.overrideGrade[1],
  };
  const stopGradingState = {
    show: showState.stopGrading[0],
    setShow: showState.stopGrading[1],
  };

  const { startGrading, cancelGrading } = useGrading(); // eslint-disable-line react-hooks/rules-of-hooks
  const { gradeStatus, gradingStatus } = useSelectedSubmission(); // eslint-disable-line react-hooks/rules-of-hooks
  const requests = useRequests(); // eslint-disable-line react-hooks/rules-of-hooks
  const gradeIsPending = requests.submitGrade.isPending;
  const lockIsPending = requests.setLock.isPending;

  const hide = gradingStatus === statuses.locked;
  if (hide) {
    return { hide };
  }
  return {
    hide,
    overrideGradeArgs: module.overrideGradeArgs({
      startGrading,
      overrideGradeState,
    }),
    stopGradingArgs: module.stopGradingArgs({
      cancelGrading,
      stopGradingState,
      isGraded: gradeStatus === statuses.graded,
    }),
    buttonArgs: module.buttonArgs({
      intl,
      startGrading,
      stopGradingState,
      overrideGradeState,
      isPending: lockIsPending || gradeIsPending,
      gradingStatus,
    }),
  };
};
