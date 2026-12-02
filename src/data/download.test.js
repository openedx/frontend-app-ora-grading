/* eslint-disable no-import-assign -- download.js calls its own exports through a self-import, so these tests stub them by assignment */
import * as zip from '@zip.js/zip.js';
import FileSaver from 'file-saver';

import api from '@src/data/services/lms/api';
import * as download from './download';

const mockBlobWriter = jest.fn();
const mockTextReader = jest.fn();
const mockBlobReader = jest.fn();

const mockZipAdd = jest.fn();
const mockZipClose = jest.fn();

jest.mock('@zip.js/zip.js', () => {
  const files = [];
  return {
    ZipWriter: jest.fn().mockImplementation(() => ({
      add: mockZipAdd.mockImplementation((file, content) => files.push([file, content])),
      close: mockZipClose.mockImplementation(() => Promise.resolve(files)),
      files,
    })),
    BlobWriter: function _() {
      return mockBlobWriter;
    },
    TextReader: function _() {
      return mockTextReader;
    },
    BlobReader: function _() {
      return mockBlobReader;
    },
  };
});

jest.mock('file-saver', () => ({
  saveAs: jest.fn(),
}));

describe('download helpers', () => {
  const mockFile = (name) => ({
    downloadUrl: `home/${name}`,
    name,
    description: `${name} description`,
    size: name.length,
  });
  const files = [mockFile('test-file1.jpg'), mockFile('test-file2.pdf')];
  const blobs = ['blob1', 'blob2'];
  const locationId = 'test-location-id';
  const submissionUUID = 'submission-uuid';
  const username = 'student-name';

  describe('genManifest', () => {
    test('returns a list of strings with filename and description for each file', () => {
      expect(download.genManifest(files)).toEqual(
        [
          `Filename: 0-${files[0].name}\nDescription: ${files[0].description}\nSize: ${files[0].size}`,
          `Filename: 1-${files[1].name}\nDescription: ${files[1].description}\nSize: ${files[0].size}`,
        ].join('\n\n'),
      );
    });
  });

  describe('zipFiles', () => {
    test('zips files and manifest', () => {
      const mockZipWriter = new zip.ZipWriter();
      return download.zipFiles(files, blobs, username, locationId).then(() => {
        expect(mockZipWriter.files).toEqual([
          ['manifest.txt', mockTextReader],
          [`0-${files[0].name}`, mockBlobReader],
          [`1-${files[1].name}`, mockBlobReader],
        ]);
        expect(mockZipAdd).toHaveBeenCalledTimes(mockZipWriter.files.length);
        expect(mockZipClose).toHaveBeenCalledTimes(1);
        expect(FileSaver.saveAs).toHaveBeenCalledWith(
          mockZipWriter.files,
          `${username}-${locationId}.zip`,
        );
      });
    });
  });

  describe('downloadFile', () => {
    let fetch;
    const blob = 'test-blob';
    const file = files[0];
    beforeEach(() => {
      fetch = window.fetch;
      window.fetch = jest.fn();
    });
    afterEach(() => {
      window.fetch = fetch;
    });
    it('returns blob output if successful', async () => {
      window.fetch.mockReturnValue(Promise.resolve({ ok: true, blob: () => blob }));
      await expect(download.downloadFile(file)).resolves.toEqual(blob);
    });
    it('throws if not successful', async () => {
      const failFetchStatusText = 'failed to fetch';
      window.fetch.mockReturnValue(Promise.resolve({ ok: false, statusText: failFetchStatusText }));
      await expect(download.downloadFile(file)).rejects.toThrow(failFetchStatusText);
    });
  });

  describe('downloadBlobs', () => {
    let downloadFile;
    beforeEach(() => {
      downloadFile = download.downloadFile;
      download.downloadFile = jest.fn((file) => Promise.resolve(file.name));
    });
    afterEach(() => {
      download.downloadFile = downloadFile;
    });

    it('returns a mapping of all files to download action', async () => {
      const downloadBlobs = await download.downloadBlobs(files);
      expect(download.downloadFile).toHaveBeenCalledTimes(files.length);
      expect(downloadBlobs.blobs).toEqual(files.map(file => file.name));
      expect(downloadBlobs.files).toEqual(files);
    });

    it('rejects with a DownloadException listing the failed files', async () => {
      download.downloadFile = jest.fn(() => {
        throw new Error();
      });
      await expect(download.downloadBlobs(files))
        .rejects.toEqual(download.DownloadException(files.map(file => file.name)));
      expect(download.downloadFile).toHaveBeenCalledTimes(files.length);
    });
  });

  describe('getSubmissionFiles', () => {
    let fetchSubmissionFiles;
    beforeEach(() => {
      fetchSubmissionFiles = api.fetchSubmissionFiles;
    });
    afterEach(() => {
      api.fetchSubmissionFiles = fetchSubmissionFiles;
    });
    it('returns the files from api.fetchSubmissionFiles on success', async () => {
      api.fetchSubmissionFiles = jest.fn(() => Promise.resolve({ files }));
      await expect(download.getSubmissionFiles(locationId, submissionUUID)).resolves.toEqual(files);
      expect(api.fetchSubmissionFiles).toHaveBeenCalledWith(locationId, submissionUUID);
    });
    it('throws FetchSubmissionFilesException on fetch failure', async () => {
      api.fetchSubmissionFiles = () => Promise.reject();
      await expect(download.getSubmissionFiles(locationId, submissionUUID))
        .rejects.toEqual(download.FetchSubmissionFilesException());
    });
  });

  describe('downloadFiles', () => {
    let originals;
    beforeEach(() => {
      originals = {
        zipFiles: download.zipFiles,
        downloadBlobs: download.downloadBlobs,
        getSubmissionFiles: download.getSubmissionFiles,
      };
      download.zipFiles = jest.fn(() => Promise.resolve());
      download.downloadBlobs = jest.fn(() => Promise.resolve({ blobs, files }));
      download.getSubmissionFiles = jest.fn(() => Promise.resolve(files));
    });
    afterEach(() => {
      Object.assign(download, originals);
    });
    it('fetches the file list, downloads the blobs, and zips them', async () => {
      await download.downloadFiles({ locationId, submissionUUID, username });
      expect(download.getSubmissionFiles).toHaveBeenCalledWith(locationId, submissionUUID);
      expect(download.downloadBlobs).toHaveBeenCalledWith(files);
      expect(download.zipFiles).toHaveBeenCalledWith(files, blobs, username, locationId);
    });
    it('rejects with the error of any step', async () => {
      const blobsError = download.DownloadException(['arbitrary']);
      download.downloadBlobs = () => Promise.reject(blobsError);
      await expect(download.downloadFiles({ locationId, submissionUUID, username }))
        .rejects.toEqual(blobsError);
      expect(download.zipFiles).not.toHaveBeenCalled();
    });
  });
});
