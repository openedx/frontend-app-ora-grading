import React, { useMemo } from 'react';
import { MathJax } from 'better-react-mathjax';

import { Card } from '@openedx/paragon';

import createDOMPurify from 'dompurify';

import parse from 'html-react-parser';

import { useOraMetadata, useSelectedSubmission } from 'data/hooks';
import { fileUploadResponseOptions } from 'data/services/lms/constants';

import { getConfig } from '@edx/frontend-platform';
import SubmissionFiles from './SubmissionFiles';
import PreviewDisplay from './PreviewDisplay';
import PromptDisplay from './PromptDisplay';
import './ResponseDisplay.scss';

const defaultResponse = {
  text: [],
  files: [],
};

/**
 * <ResponseDisplay />
 */
export const ResponseDisplay = () => {
  const { response = defaultResponse } = useSelectedSubmission();
  const {
    prompts: rawPrompts,
    fileUploadResponseConfig = fileUploadResponseOptions.none,
  } = useOraMetadata();
  // Sanitizing and parsing is costly, and this re-renders on every keystroke in the rubric.
  const formattedHtml = useMemo(() => {
    const purify = createDOMPurify(window);
    return (text) => {
      const cleanedText = text.replaceAll(/\.\.\/asset/g, `${getConfig().LMS_BASE_URL}/asset`);
      return parse(purify.sanitize(cleanedText));
    };
  }, []);

  const prompts = useMemo(() => rawPrompts.map(formattedHtml), [rawPrompts, formattedHtml]);
  const textContents = useMemo(
    () => response.text.map(formattedHtml),
    [response.text, formattedHtml],
  );
  const submittedFiles = response.files;
  const allowFileUpload = fileUploadResponseConfig !== fileUploadResponseOptions.none;
  const multiPrompt = prompts.length > 1;

  return (
    <div className="response-display">
      {!multiPrompt && <PromptDisplay prompt={prompts[0]} />}
      {allowFileUpload && <SubmissionFiles files={submittedFiles} data-testid="submission-files" />}
      {allowFileUpload && <PreviewDisplay files={submittedFiles} data-testid="allow-file-upload" />}
      {
        /*  eslint-disable react/no-array-index-key */
        textContents.map((textContent, index) => (
          <MathJax key={index}>
            { multiPrompt && <PromptDisplay prompt={prompts[index]} /> }
            <Card className="response-display-card">
              <Card.Section className="response-display-text-content" data-testid="response-display-text-content">
                {textContent}
              </Card.Section>
            </Card>
          </MathJax>
        ))
      }
    </div>
  );
};

export default ResponseDisplay;
