import { describe, expect, it } from 'vitest';
import { getDashboardPathByRole, getWorkspacePathByRole } from './utils/auth';

describe('role route helpers', () => {
  it('returns dashboard path for known roles', () => {
    expect(getDashboardPathByRole('admin')).toBe('/admin');
    expect(getDashboardPathByRole('pharmacien')).toBe('/pharmacien');
    expect(getDashboardPathByRole('infirmier')).toBe('/infirmiere');
  });

  it('returns workspace path for known roles', () => {
    expect(getWorkspacePathByRole('patient')).toBe('/patient/espace-3d');
    expect(getWorkspacePathByRole('receptionniste')).toBe('/receptionniste/espace-3d');
  });

  it('falls back to login for unknown roles', () => {
    expect(getDashboardPathByRole('unknown-role')).toBe('/login');
    expect(getWorkspacePathByRole('unknown-role')).toBe('/login');
  });
});
