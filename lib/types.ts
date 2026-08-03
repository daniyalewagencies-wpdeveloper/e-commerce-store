export type DownloadResult<T> = {
  data: T | null;
  error: any | null;
};

export default DownloadResult;
