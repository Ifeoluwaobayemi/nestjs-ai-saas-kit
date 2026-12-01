import { Injectable } from '@nestjs/common';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma.service';

@Injectable()
export class TenantsService {
  constructor(private readonly prisma: PrismaService) {}

  async listMembers(tenantId: string) {
    return this.prisma.user.findMany({
      where: { tenantId },
      select: { id: true, email: true, fullName: true, role: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  async inviteMember(tenantId: string, input: { email: string; fullName: string; role: Role; password: string }) {
    const passwordHash = await bcrypt.hash(input.password, 10);
    return this.prisma.user.create({
      data: {
        email: input.email.toLowerCase().trim(),
        fullName: input.fullName.trim(),
        role: input.role,
        passwordHash,
        tenantId,
      },
      select: { id: true, email: true, fullName: true, role: true, createdAt: true },
    });
  }
}
