import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma.service';

export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
  tenantId: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async registerTenantOwner(input: {
    organizationName: string;
    slug: string;
    fullName: string;
    email: string;
    password: string;
  }) {
    const existingTenant = await this.prisma.tenant.findUnique({
      where: { slug: input.slug.toLowerCase().trim() },
    });
    if (existingTenant) {
      throw new ConflictException('Organization slug already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const result = await this.prisma.$transaction(async (tx) => {
      const tenant = await tx.tenant.create({
        data: {
          name: input.organizationName.trim(),
          slug: input.slug.toLowerCase().trim(),
        },
      });
      const user = await tx.user.create({
        data: {
          email: input.email.toLowerCase().trim(),
          passwordHash,
          fullName: input.fullName.trim(),
          role: Role.OWNER,
          tenantId: tenant.id,
        },
      });
      return { tenant, user };
    });

    const payload: JwtPayload = {
      sub: result.user.id,
      email: result.user.email,
      role: result.user.role,
      tenantId: result.tenant.id,
    };

    return {
      accessToken: await this.jwtService.signAsync(payload),
      tenant: { id: result.tenant.id, name: result.tenant.name, slug: result.tenant.slug },
      user: { id: result.user.id, email: result.user.email, fullName: result.user.fullName, role: result.user.role },
    };
  }

  async login(email: string, password: string, tenantSlug?: string) {
    const normalizedEmail = email.toLowerCase().trim();
    const user = await this.prisma.user.findFirst({
      where: {
        email: normalizedEmail,
        ...(tenantSlug ? { tenant: { slug: tenantSlug.toLowerCase().trim() } } : {}),
      },
      include: { tenant: true },
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
    };

    return {
      accessToken: await this.jwtService.signAsync(payload),
      tenant: { id: user.tenant.id, name: user.tenant.name, slug: user.tenant.slug },
      user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role },
    };
  }
}
