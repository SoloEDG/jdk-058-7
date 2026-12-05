import type { InterceptConfig } from './types';

export const defaultIntercept = (): InterceptConfig => ({
  releaseStart: 0, releaseSpan: 7,
  a: { span: 6, capacity: 120, offset: 0 },
  b: { span: 12, capacity: 60, offset: 0 },
  error: 0,
});

export const ERROR_STEPS = [0, 1, 2, 3, 5];
