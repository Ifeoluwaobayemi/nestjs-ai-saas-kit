import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { RolesGuard } from '../src/auth/roles.guard';

describe('RolesGuard', () => {
  const reflector = new Reflector();
  const guard = new RolesGuard(reflector);

  const createContext = (role: Role): ExecutionContext =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({ user: { sub: 'u1', email: 'a@b.com', role, tenantId: 't1' } }),
      }),
    }) as unknown as ExecutionContext;

  it('allows OWNER when OWNER or ADMIN is required', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([Role.OWNER, Role.ADMIN]);
    expect(guard.canActivate(createContext(Role.OWNER))).toBe(true);
  });

  it('denies MEMBER when OWNER or ADMIN is required', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([Role.OWNER, Role.ADMIN]);
    expect(() => guard.canActivate(createContext(Role.MEMBER))).toThrow(ForbiddenException);
  });
});
