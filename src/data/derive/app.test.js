import { feedbackRequirement, oraTypes } from '@src/data/services/lms/constants';

import * as app from './app';

const oraMetadata = {
  name: 'test-ora-name',
  prompts: [
    { description: 'test-ora-prompt' },
    { description: 'test-second-prompt' },
  ],
  type: 'test-ora-type',
  fileUploadResponseConfig: 'file-upload-response-config',
  rubricConfig: {
    feedback: 'optional',
    feedbackPrompt: 'test-feedback-prompt',
    criteria: [
      { orderNum: 0, name: 'critERia0', feedback: 'optional' },
      { orderNum: 1, name: 'critEriA1', feedback: 'disabled' },
      { orderNum: 2, name: 'cRIteria2', feedback: 'required' },
    ],
  },
};
const { rubricConfig } = oraMetadata;

describe('app derivations', () => {
  test('defaults match the old app slice initial state', () => {
    expect(app.defaults.courseMetadata).toEqual({
      name: '', number: '', org: '', courseId: '',
    });
    expect(app.defaults.oraMetadata).toEqual({
      prompts: [], name: '', type: '', rubricConfig: null,
    });
    expect(app.defaults.submissions).toEqual({});
  });
  test('courseId returns course id from courseMetadata', () => {
    expect(app.courseId({ courseId: 'test-course-id' })).toEqual('test-course-id');
  });
  describe('ora', () => {
    test('name', () => {
      expect(app.ora.name(oraMetadata)).toEqual(oraMetadata.name);
    });
    test('prompts returns prompt descriptions, or [] if there are none', () => {
      expect(app.ora.prompts(oraMetadata)).toEqual(['test-ora-prompt', 'test-second-prompt']);
      expect(app.ora.prompts({})).toEqual([]);
    });
    test('fileUploadResponseConfig', () => {
      expect(app.ora.fileUploadResponseConfig(oraMetadata))
        .toEqual(oraMetadata.fileUploadResponseConfig);
    });
    test('isIndividual', () => {
      expect(app.ora.isIndividual({ type: oraTypes.individual })).toEqual(true);
      expect(app.ora.isIndividual({ type: oraTypes.team })).toEqual(false);
    });
    test('isTeam is true only for a team ORA, not before the type is known', () => {
      expect(app.ora.isTeam({ type: oraTypes.team })).toEqual(true);
      expect(app.ora.isTeam({ type: oraTypes.individual })).toEqual(false);
      expect(app.ora.isTeam({ type: '' })).toEqual(false);
    });
  });
  describe('rubric', () => {
    test('config returns rubricConfig from oraMetadata', () => {
      expect(app.rubric.config(oraMetadata)).toEqual(rubricConfig);
    });
    test('hasConfig', () => {
      expect(app.rubric.hasConfig(rubricConfig)).toEqual(true);
      expect(app.rubric.hasConfig(undefined)).toEqual(false);
      expect(app.rubric.hasConfig(null)).toEqual(false);
    });
    test('tolerates a missing rubric config', () => {
      [null, undefined].forEach((config) => {
        expect(app.rubric.feedbackConfig(config)).toBeUndefined();
        expect(app.rubric.feedbackPrompt(config)).toBeUndefined();
        expect(app.rubric.criteria(config)).toEqual([]);
        expect(app.rubric.criterionConfig(config, 0)).toBeUndefined();
        expect(app.rubric.criterionFeedbackConfig(config, 0)).toBeUndefined();
        expect(app.rubric.criteriaIndices(config)).toEqual([]);
      });
      expect(app.rubric.config(undefined)).toBeUndefined();
      expect(app.rubric.criteria({})).toEqual([]);
    });
    test('feedbackConfig', () => {
      expect(app.rubric.feedbackConfig(rubricConfig)).toEqual(rubricConfig.feedback);
    });
    test('feedbackPrompt', () => {
      expect(app.rubric.feedbackPrompt(rubricConfig)).toEqual(rubricConfig.feedbackPrompt);
    });
    test('criteria', () => {
      expect(app.rubric.criteria(rubricConfig)).toEqual(rubricConfig.criteria);
    });
    test('criterionConfig returns config by orderNum/index', () => {
      [0, 1, 2].forEach((orderNum) => {
        expect(app.rubric.criterionConfig(rubricConfig, orderNum))
          .toEqual(rubricConfig.criteria[orderNum]);
      });
    });
    test('criterionFeedbackConfig', () => {
      [0, 1, 2].forEach((orderNum) => {
        expect(app.rubric.criterionFeedbackConfig(rubricConfig, orderNum))
          .toEqual(rubricConfig.criteria[orderNum].feedback);
      });
    });
    test('criteriaIndices returns ordered list of orderNum values', () => {
      expect(app.rubric.criteriaIndices(rubricConfig)).toEqual([0, 1, 2]);
    });
  });
  describe('shouldIncludeFeedback', () => {
    it('returns true if the passed feedback is optional or required', () => {
      expect(app.shouldIncludeFeedback(feedbackRequirement.optional)).toEqual(true);
      expect(app.shouldIncludeFeedback(feedbackRequirement.required)).toEqual(true);
      expect(app.shouldIncludeFeedback(feedbackRequirement.disabled)).toEqual(false);
      expect(app.shouldIncludeFeedback('arbitrary')).toEqual(false);
    });
  });
  describe('fillGradeData', () => {
    const criteria = [
      { name: 'criteria1', orderNum: 0, feedback: feedbackRequirement.optional },
      { name: 'criteria2', orderNum: 1, feedback: feedbackRequirement.disabled },
      { name: 'criteria3', orderNum: 2, feedback: feedbackRequirement.required },
    ];
    const config = { feedback: feedbackRequirement.required, criteria };
    const data = { arbitrary: 'data', criteria };

    it('returns passed gradeData if rubric config is not loaded', () => {
      expect(app.fillGradeData(undefined, data)).toEqual(data);
      expect(app.fillGradeData(undefined, null)).toEqual(null);
      expect(app.fillGradeData(null, null)).toEqual(null);
    });
    it('returns the passed gradeData if it contains criteria', () => {
      expect(app.fillGradeData(config, data)).toBe(data);
    });
    describe('gradeData is not passed', () => {
      it('adds overall feedback iff is configured for inclusion', () => {
        expect(app.fillGradeData(config, null).overallFeedback).toEqual('');
        expect(app.fillGradeData(
          { ...config, feedback: feedbackRequirement.disabled },
          null,
        ).overallFeedback).toEqual(undefined);
      });
      it('fills criteria with name, orderNum, feedback per config and empty selection', () => {
        expect(app.fillGradeData(config, null).criteria).toEqual([
          {
            name: 'criteria1', orderNum: 0, feedback: '', selectedOption: '',
          },
          { name: 'criteria2', orderNum: 1, selectedOption: '' },
          {
            name: 'criteria3', orderNum: 2, feedback: '', selectedOption: '',
          },
        ]);
      });
    });
  });
});
