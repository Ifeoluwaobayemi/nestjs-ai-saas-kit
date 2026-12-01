import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { IsEmail, IsEnum, IsString, MinLength } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { JwtPayload } from '../auth/auth.service';
import { TenantsService } from './tenants.service';

class InviteMemberDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(2)
  fullName!: string;

  @IsEnum(Role)
  role!: Role;

  @IsString()
  @MinLength(8)
  password!: string;
}

@Controller('v1/workspace')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Get('members')
  listMembers(@Req() req: { user: JwtPayload }) {
    return this.tenantsService.listMembers(req.user.tenantId);
  }

  @Post('members')
  @Roles(Role.OWNER, Role.ADMIN)
  inviteMember(@Req() req: { user: JwtPayload }, @Body() dto: InviteMemberDto) {
    return this.tenantsService.inviteMember(req.user.tenantId, dto);
  }
}
