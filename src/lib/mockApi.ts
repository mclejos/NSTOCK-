import { PrototypeControls } from '../types';

export class MockApiError extends Error {
  code: 'OFFLINE' | 'SERVER_500' | 'TIMEOUT';
  constructor(code: 'OFFLINE' | 'SERVER_500' | 'TIMEOUT', message: string) {
    super(message);
    this.code = code;
    this.name = 'MockApiError';
  }
}

export async function mockRequest<T>(
  executor: () => T,
  controls: PrototypeControls,
  options?: { allowOfflineQueue?: boolean; skipLatency?: boolean }
): Promise<T> {
  const delay = options?.skipLatency
    ? 0
    : controls.slowNetwork
      ? 2400
      : 420 + Math.floor(Math.random() * 520);

  await new Promise((resolve) => setTimeout(resolve, delay));

  if (controls.simulateOffline) {
    throw new MockApiError('OFFLINE', 'Network is offline');
  }
  if (controls.simulateTimeout) {
    throw new MockApiError('TIMEOUT', 'Request timed out');
  }
  if (controls.simulateServerError) {
    throw new MockApiError('SERVER_500', 'Internal server error (500)');
  }

  return executor();
}
