import { useEffect, useState } from 'react';
import { get } from 'axios';

import { StrictDict } from '@src/utils';
import * as module from './textHooks';

export const state = StrictDict({
  content: (val) => useState(val), // eslint-disable-line react-hooks/rules-of-hooks
});

export const fetchFile = async ({
  setContent,
  url,
  onError,
  onSuccess,
}) => get(url)
  .then(({ data }) => {
    onSuccess();
    setContent(data);
  })
  .catch((e) => onError(e.response?.status));

export const rendererHooks = ({ url, onError, onSuccess }) => {
  const [content, setContent] = module.state.content('');
  useEffect(() => { // eslint-disable-line react-hooks/rules-of-hooks
    module.fetchFile({
      setContent,
      url,
      onError,
      onSuccess,
    });
  }, [onError, onSuccess, setContent, url]);
  return { content };
};
