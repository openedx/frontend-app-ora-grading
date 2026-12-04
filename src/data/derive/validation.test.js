import { feedbackRequirement } from '@src/data/services/lms/constants';

import * as validation from './validation';

const testValue = 'MY test VAlue';

describe('validation derivations', () => {
  const requiredConfig = { feedback: feedbackRequirement.required };
  const optionalConfig = { feedback: feedbackRequirement.optional };

  test('show defaults to false', () => {
    expect(validation.show({ showValidation: true })).toEqual(true);
    expect(validation.show({})).toEqual(false);
    expect(validation.show(undefined)).toEqual(false);
  });

  describe('overallFeedback', () => {
    describe('feedback is required', () => {
      it('returns true if overallFeedback provided', () => {
        expect(validation.overallFeedback({ overallFeedback: testValue }, requiredConfig))
          .toEqual(true);
      });
      it('returns false if overallFeedback is empty', () => {
        expect(validation.overallFeedback({ overallFeedback: '' }, requiredConfig))
          .toEqual(false);
      });
    });
    it('returns true if overallFeedback is optional', () => {
      expect(validation.overallFeedback({ overallFeedback: null }, optionalConfig)).toEqual(true);
    });
  });

  test('overallFeedbackIsInvalid is true iff set to show and overallFeedback is invalid', () => {
    expect(validation.overallFeedbackIsInvalid(false, false)).toEqual(false);
    expect(validation.overallFeedbackIsInvalid(false, true)).toEqual(false);
    expect(validation.overallFeedbackIsInvalid(true, true)).toEqual(false);
    expect(validation.overallFeedbackIsInvalid(true, false)).toEqual(true);
  });

  describe('criteria', () => {
    const feedbackOptional = { feedback: feedbackRequirement.optional, options: [1] };
    const feedbackRequired = { feedback: feedbackRequirement.required, options: [1] };
    it('feedback is false iff feedback is required and not provided', () => {
      const validFeedback = { feedback: 'Fair' };
      const emptyFeedback = { feedback: '' };
      const output = validation.criteria(
        { criteria: [validFeedback, validFeedback, emptyFeedback] },
        { criteria: [feedbackOptional, feedbackRequired, feedbackRequired] },
      );
      expect(output.map(({ feedback }) => feedback)).toEqual([true, true, false]);
    });
    it('selectedOption is false iff selectedOption is empty', () => {
      const output = validation.criteria(
        { criteria: [{ selectedOption: 'Fair' }, { selectedOption: '' }] },
        { criteria: [feedbackOptional, feedbackOptional] },
      );
      expect(output.map(({ selectedOption }) => selectedOption)).toEqual([true, false]);
    });
    it('selectedOption is true if criteria options are empty', () => {
      const emptyOptions = { ...feedbackOptional, options: [] };
      const output = validation.criteria(
        { criteria: [{ selectedOption: '' }, { selectedOption: 'Invalid' }] },
        { criteria: [emptyOptions, emptyOptions] },
      );
      expect(output.map(({ selectedOption }) => selectedOption)).toEqual([true, true]);
    });
    it('flags nothing with no draft, or no draft criteria', () => {
      const config = { criteria: [feedbackRequired, feedbackRequired] };
      const valid = { feedback: true, selectedOption: true };
      expect(validation.criteria(undefined, config)).toEqual([valid, valid]);
      expect(validation.criteria({}, config)).toEqual([valid, valid]);
      expect(validation.criteria({ criteria: [] }, config)).toEqual([valid, valid]);
    });
  });

  test('criterion returns the entry at orderNum', () => {
    expect(validation.criterion(['a', 'b'], 1)).toEqual('b');
  });

  test('criterionFeedbackIsInvalid is true iff set to show and feedback is invalid', () => {
    expect(validation.criterionFeedbackIsInvalid(true, { feedback: false })).toEqual(true);
    expect(validation.criterionFeedbackIsInvalid(true, { feedback: true })).toEqual(false);
    expect(validation.criterionFeedbackIsInvalid(false, { feedback: false })).toEqual(false);
  });

  test('criterionSelectedOptionIsInvalid is true iff set to show and option is invalid', () => {
    const run = (show, selectedOption) => (
      validation.criterionSelectedOptionIsInvalid(show, { selectedOption })
    );
    expect(run(false, false)).toEqual(false);
    expect(run(false, true)).toEqual(false);
    expect(run(true, true)).toEqual(false);
    expect(run(true, false)).toEqual(true);
  });

  test('isValidForSubmit is true iff overall feedback and every criterion are valid', () => {
    const validResponse = { feedback: true, selectedOption: true };
    expect(validation.isValidForSubmit(true, [validResponse])).toEqual(true);
    expect(validation.isValidForSubmit(true, [{ ...validResponse, feedback: false }]))
      .toEqual(false);
    expect(validation.isValidForSubmit(true, [{ ...validResponse, selectedOption: false }]))
      .toEqual(false);
    expect(validation.isValidForSubmit(false, [validResponse])).toEqual(false);
  });
});
