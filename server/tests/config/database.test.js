import { describe, expect, it } from 'vitest';
import { getDatabaseStatus } from '../../src/config/database.js';

describe('database status', () => {
  it('reports only connected or disconnected, never driver internals', () => {
    expect(['connected', 'disconnected']).toContain(getDatabaseStatus());
  });
});
