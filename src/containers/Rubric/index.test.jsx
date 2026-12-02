import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import api from '@src/data/services/lms/api';
import { useGrading } from '@src/data/hooks';
import { gradeStatuses, lockStatuses } from '@src/data/services/lms/constants';
import { renderWithProviders, testLocationId } from '@src/test/renderWithProviders';

import RubricDefault, { Rubric } from '.';

jest.mock('@src/data/services/lms/api', () => ({
  initializeApp: jest.fn(),
  fetchSubmission: jest.fn(),
  lockSubmission: jest.fn(),
  unlockSubmission: jest.fn(),
  batchUnlockSubmissions: jest.fn(),
  updateGrade: jest.fn(),
  fetchSubmissionFiles: jest.fn(),
}));

const submissionUUID = 'submission-uuid';
const rubricConfig = {
  feedback: 'required',
  feedbackPrompt: 'Overall feedback prompt',
  criteria: [
    {
      orderNum: 0,
      name: 'ideas',
      prompt: 'Ideas prompt',
      feedback: 'required',
      options: [
        {
          name: 'poor', label: 'Poor', points: 0, explanation: 'Poor ideas',
        },
        {
          name: 'good', label: 'Good', points: 2, explanation: 'Good ideas',
        },
      ],
    },
    {
      orderNum: 1,
      name: 'style',
      prompt: 'Style prompt',
      feedback: 'disabled',
      options: [
        {
          name: 'plain', label: 'Plain', points: 0, explanation: 'Plain style',
        },
        {
          name: 'elegant', label: 'Elegant', points: 1, explanation: 'Elegant style',
        },
      ],
    },
  ],
};
const initializeData = {
  courseMetadata: { courseId: 'course-id' },
  oraMetadata: {
    name: 'ora', type: 'individual', prompts: [], rubricConfig,
  },
  submissions: { [submissionUUID]: { submissionUUID, username: 'user' } },
};
const emptyDraft = {
  overallFeedback: '',
  criteria: [
    {
      name: 'ideas', orderNum: 0, feedback: '', selectedOption: '',
    },
    { name: 'style', orderNum: 1, selectedOption: '' },
  ],
};
const validDraft = {
  overallFeedback: 'Nice work',
  criteria: [
    {
      name: 'ideas', orderNum: 0, feedback: 'Solid', selectedOption: 'good',
    },
    { name: 'style', orderNum: 1, selectedOption: 'plain' },
  ],
};
const savedGrade = {
  overallFeedback: 'Saved overall',
  criteria: [
    { selectedOption: 'good', feedback: 'Saved ideas' },
    { selectedOption: 'elegant' },
  ],
};
const inProgress = {
  lockStatus: lockStatuses.inProgress,
  gradeStatus: gradeStatuses.ungraded,
  gradeData: {},
};
const gradedResponse = {
  lockStatus: lockStatuses.unlocked,
  gradeStatus: gradeStatuses.graded,
  gradeData: savedGrade,
};

const CancelGrading = () => {
  const { cancelGrading } = useGrading();
  return <button type="button" onClick={cancelGrading}>cancel grading</button>;
};

const teamInitializeData = {
  ...initializeData,
  oraMetadata: { ...initializeData.oraMetadata, type: 'team' },
};

const renderRubric = ({
  submission = inProgress,
  draft = emptyDraft,
  ui = <Rubric />,
  isTeam = false,
} = {}) => renderWithProviders(ui, {
  initializeData: isTeam ? teamInitializeData : initializeData,
  submissions: { [submissionUUID]: submission },
  gradingState: {
    selection: [submissionUUID],
    activeIndex: 0,
    showReview: true,
    gradingData: draft ? { [submissionUUID]: draft } : {},
  },
});

const submitButton = () => screen.queryByRole('button', { name: /submit grade/i });
const overallFeedbackInput = (container) => container.querySelector(
  'textarea.rubric-feedback, .rubric-feedback textarea',
);

describe('Rubric Container', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('exports the same component as named and default', () => {
    expect(RubricDefault).toBe(Rubric);
  });

  describe('while grading', () => {
    it('renders the rubric, every criterion, overall feedback and the submit button', () => {
      renderRubric();
      expect(screen.getByRole('heading', { name: /rubric/i })).toBeInTheDocument();
      expect(screen.getByText('Ideas prompt')).toBeInTheDocument();
      expect(screen.getByText('Style prompt')).toBeInTheDocument();
      expect(screen.getByText('Overall comments')).toBeInTheDocument();
      expect(submitButton()).toBeInTheDocument();
      expect(submitButton()).not.toHaveAttribute('aria-disabled', 'true');
    });

    it('updates the draft on screen when selecting options and typing feedback', async () => {
      const user = userEvent.setup();
      const { container } = renderRubric();
      await user.click(screen.getByRole('radio', { name: 'Good' }));
      await user.click(screen.getByRole('radio', { name: 'Plain' }));
      await user.type(screen.getByTestId('criterion-feedback-input'), 'Solid');
      await user.type(overallFeedbackInput(container), 'Nice work');

      expect(screen.getByRole('radio', { name: 'Good' })).toBeChecked();
      expect(screen.getByRole('radio', { name: 'Poor' })).not.toBeChecked();
      expect(screen.getByRole('radio', { name: 'Plain' })).toBeChecked();
      expect(screen.getByTestId('criterion-feedback-input')).toHaveValue('Solid');
      expect(overallFeedbackInput(container)).toHaveValue('Nice work');

      api.updateGrade.mockResolvedValue(gradedResponse);
      await user.click(submitButton());
      await waitFor(() => expect(api.updateGrade).toHaveBeenCalledTimes(1));
      expect(api.updateGrade).toHaveBeenCalledWith(
        testLocationId,
        submissionUUID,
        { ...validDraft, showValidation: false },
      );
    });

    it('sends nothing and flags the invalid fields when required fields are missing', async () => {
      const user = userEvent.setup();
      renderRubric();
      expect(screen.queryByText('Rubric selection is required')).not.toBeInTheDocument();
      await user.click(submitButton());

      expect(screen.getAllByText('Rubric selection is required')).toHaveLength(2);
      expect(screen.getByTestId('criterion-feedback-error-msg')).toBeInTheDocument();
      expect(screen.getByText('The overall feedback is required')).toBeInTheDocument();
      expect(api.updateGrade).not.toHaveBeenCalled();
    });

    it('only flags the fields that are still missing', async () => {
      const user = userEvent.setup();
      renderRubric({
        draft: {
          ...validDraft,
          criteria: [validDraft.criteria[0], { ...validDraft.criteria[1], selectedOption: '' }],
        },
      });
      await user.click(submitButton());

      expect(screen.getAllByText('Rubric selection is required')).toHaveLength(1);
      expect(screen.queryByTestId('criterion-feedback-error-msg')).not.toBeInTheDocument();
      expect(screen.queryByText('The overall feedback is required')).not.toBeInTheDocument();
      expect(api.updateGrade).not.toHaveBeenCalled();
    });

    it('submits a valid draft once and shows the complete state', async () => {
      const user = userEvent.setup();
      api.updateGrade.mockResolvedValue(gradedResponse);
      renderRubric({ draft: validDraft });
      await user.click(submitButton());

      await waitFor(() => expect(screen.getByRole('button', { name: /grade submitted/i })).toBeInTheDocument());
      expect(screen.getByRole('button', { name: /grade submitted/i }))
        .toHaveAttribute('aria-disabled', 'true');
      expect(api.updateGrade).toHaveBeenCalledTimes(1);
      expect(api.updateGrade).toHaveBeenCalledWith(
        testLocationId,
        submissionUUID,
        { ...validDraft, showValidation: false },
      );
      // Grading is over: the saved grade shows read-only
      expect(screen.getByRole('radio', { name: 'Elegant' })).toBeChecked();
      expect(screen.getByRole('radio', { name: 'Elegant' })).toBeDisabled();
    });

    it('shows the pending state while the grade request is pending', async () => {
      const user = userEvent.setup();
      api.updateGrade.mockReturnValue(new Promise(() => {}));
      renderRubric({ draft: validDraft });
      await user.click(submitButton());

      const button = await screen.findByRole('button', { name: /submitting grade/i });
      expect(button).toHaveAttribute('aria-disabled', 'true');
    });

    it('shows the pending state while the lock request is pending', async () => {
      const user = userEvent.setup();
      api.unlockSubmission.mockReturnValue(new Promise(() => {}));
      renderRubric({
        ui: (
          <>
            <Rubric />
            <CancelGrading />
          </>
        ),
      });
      await user.click(screen.getByRole('button', { name: 'cancel grading' }));

      const button = await screen.findByRole('button', { name: /submitting grade/i });
      expect(button).toHaveAttribute('aria-disabled', 'true');
    });
  });

  describe('for a team ORA', () => {
    it('disables the submit button, and a click sends nothing', async () => {
      const user = userEvent.setup();
      renderRubric({ draft: validDraft, isTeam: true });
      expect(submitButton()).toBeDisabled();
      await user.click(submitButton());
      expect(api.updateGrade).not.toHaveBeenCalled();
      expect(submitButton()).toBeInTheDocument();
    });

    it('keeps the rubric inputs working', async () => {
      const user = userEvent.setup();
      const { container } = renderRubric({ isTeam: true });
      await user.click(screen.getByRole('radio', { name: 'Good' }));
      await user.type(overallFeedbackInput(container), 'Nice work');
      expect(screen.getByRole('radio', { name: 'Good' })).toBeChecked();
      expect(overallFeedbackInput(container)).toHaveValue('Nice work');
    });
  });

  describe('in review mode (not grading)', () => {
    it('shows the saved grade read-only, with no footer', () => {
      const { container } = renderRubric({
        submission: gradedResponse,
        draft: null,
      });
      expect(screen.getByRole('heading', { name: /rubric/i })).toBeInTheDocument();
      expect(submitButton()).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /grade submitted/i })).not.toBeInTheDocument();

      expect(screen.getByRole('radio', { name: 'Good' })).toBeChecked();
      expect(screen.getByRole('radio', { name: 'Elegant' })).toBeChecked();
      screen.getAllByRole('radio').forEach((radio) => expect(radio).toBeDisabled());
      expect(screen.getByTestId('criterion-feedback-input')).toHaveValue('Saved ideas');
      expect(screen.getByTestId('criterion-feedback-input')).toBeDisabled();
      expect(overallFeedbackInput(container)).toHaveValue('Saved overall');
      expect(overallFeedbackInput(container)).toBeDisabled();
    });

    it('shows the options without a selection for an ungraded submission', () => {
      renderRubric({
        submission: { lockStatus: lockStatuses.unlocked, gradeStatus: gradeStatuses.ungraded },
        draft: null,
      });
      expect(screen.queryAllByRole('radio')).toHaveLength(0);
      expect(screen.getAllByTestId('criteria-option')).toHaveLength(4);
      expect(submitButton()).not.toBeInTheDocument();
    });
  });
});
