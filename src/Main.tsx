import { CurrentAppProvider, getSiteConfig, useIntl } from '@openedx/frontend-base';
import { MathJaxContext } from 'better-react-mathjax';
import { Helmet } from 'react-helmet';
import { useParams } from 'react-router-dom';

import { appId } from '@src/constants';
import ListView from '@src/containers/ListView';
import { GradingProvider } from '@src/data/GradingContext';
import { LocationIdProvider } from '@src/data/LocationIdContext';
import messages from '@src/messages';
import { mathJaxConfig } from '@src/utils';

// The stylesheet stays relative: tsc-alias only rewrites an alias whose target already exists in
// dist, and the Makefile copies stylesheets and assets there after it runs.
import './style.scss';

const Main = () => {
  const { formatMessage } = useIntl();
  const { locationId = '' } = useParams();
  return (
    <CurrentAppProvider appId={appId}>
      <Helmet>
        <title>{formatMessage(messages['ora-grading.page.title'], { siteName: getSiteConfig().siteName })}</title>
      </Helmet>
      <main className="ora-grading-app">
        <MathJaxContext config={mathJaxConfig}>
          <LocationIdProvider value={locationId}>
            {/* Keyed: a soft navigation to another ORA must not keep this one's selection and drafts. */}
            <GradingProvider key={locationId}>
              <ListView />
            </GradingProvider>
          </LocationIdProvider>
        </MathJaxContext>
      </main>
    </CurrentAppProvider>
  );
};

export default Main;
