export function isStorageError(err: any): boolean {
  if (!err) return false;
  // Basic heuristic: storage errors often have message or status
  return typeof err === 'object' && (typeof err.message === 'string' || typeof err.status === 'number');
}

export default isStorageError;
