import React from 'react';
import { BrowserRouter as Router } from 'react-router-dom';

import { FooterSlot } from '@edx/frontend-component-footer';
import { LearningHeader as Header } from '@edx/frontend-component-header';

import { GradingProvider } from 'data/GradingContext';
import { useCourseMetadata, useIsEnabled } from 'data/hooks';

import DemoWarning from 'containers/DemoWarning';
import ListView from 'containers/ListView';
import { MathJaxContext } from 'better-react-mathjax';

import './App.scss';
import Head from './components/Head';
import { mathJaxConfig } from './utils';

export const App = () => {
  const { courseMetadata } = useCourseMetadata();
  const isEnabled = useIsEnabled();
  return (
    <Router>
      <div>
        <Head />
        <Header
          courseTitle={courseMetadata.title}
          courseNumber={courseMetadata.number}
          courseOrg={courseMetadata.org}
          data-testid="header"
        />
        {!isEnabled && <DemoWarning />}
        <main data-testid="main">
          <MathJaxContext config={mathJaxConfig}>
            <GradingProvider>
              <ListView />
            </GradingProvider>
          </MathJaxContext>
        </main>
        <FooterSlot />
      </div>
    </Router>
  );
};

export default App;
