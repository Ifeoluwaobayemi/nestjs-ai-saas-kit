import { Body, Controller, Get, Post, Query, Req, Sse, UseGuards } from '@nestjs/common';
import { IsString, MinLength } from 'class-validator';
import { Observable, map } from 'rxjs';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { JwtPayload } from '../auth/auth.service';
import { AiService } from './ai.service';

class CreateDocumentDto {
  @IsString()
  @MinLength(2)
  title!: string;

  @IsString()
  @MinLength(5)
  content!: string;
}

@Controller('v1/ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('documents')
  createDocument(@Req() req: { user: JwtPayload }, @Body() dto: CreateDocumentDto) {
    return this.aiService.createDocument(req.user.tenantId, dto.title, dto.content);
  }

  @Get('documents')
  listDocuments(@Req() req: { user: JwtPayload }) {
    return this.aiService.listDocuments(req.user.tenantId);
  }

  @Get('runs')
  listRuns(@Req() req: { user: JwtPayload }) {
    return this.aiService.listRuns(req.user.tenantId);
  }

  @Sse('stream')
  stream(
    @Req() req: { user: JwtPayload },
    @Query('prompt') prompt: string,
  ): Observable<MessageEvent> {
    const safePrompt = (prompt || 'Summarize workspace knowledge').trim();
    return this.aiService.streamCompletion(req.user.tenantId, req.user.sub, safePrompt).pipe(
      map((payload) => ({ data: payload.data }) as MessageEvent),
    );
  }
}
