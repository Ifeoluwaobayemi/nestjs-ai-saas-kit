import { Injectable } from '@nestjs/common';
import OpenAI from 'openai';
import { Observable } from 'rxjs';
import { PrismaService } from '../prisma.service';

@Injectable()
export class AiService {
  private readonly openai: OpenAI;
  private readonly model: string;

  constructor(private readonly prisma: PrismaService) {
    this.model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY || 'sk-placeholder',
    });
  }

  async createDocument(tenantId: string, title: string, content: string) {
    return this.prisma.document.create({
      data: { tenantId, title: title.trim(), content: content.trim() },
    });
  }

  async listDocuments(tenantId: string) {
    return this.prisma.document.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async listRuns(tenantId: string) {
    return this.prisma.aiRun.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: 25,
    });
  }

  streamCompletion(tenantId: string, userId: string, prompt: string): Observable<{ data: string }> {
    return new Observable((subscriber) => {
      (async () => {
        const docs = await this.prisma.document.findMany({
          where: { tenantId },
          take: 5,
          orderBy: { createdAt: 'desc' },
        });
        const contextText = docs
          .map((d) => `[${d.title}]: ${d.content.slice(0, 800)}`)
          .join('\n\n');

        let fullText = '';
        try {
          if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY.startsWith('sk-placeholder')) {
            const fallback = `Workspace context (${docs.length} docs) processed for prompt: "${prompt}". Configure OPENAI_API_KEY for live model streaming.`;
            for (const word of fallback.split(' ')) {
              const chunk = word + ' ';
              fullText += chunk;
              subscriber.next({ data: JSON.stringify({ delta: chunk, done: false }) });
              await new Promise((r) => setTimeout(r, 25));
            }
          } else {
            const stream = await this.openai.chat.completions.create({
              model: this.model,
              stream: true,
              messages: [
                {
                  role: 'system',
                  content:
                    'You are a helpful AI assistant scoped strictly to the tenant workspace context provided.',
                },
                {
                  role: 'user',
                  content: `Workspace Context:\n${contextText || 'None'}\n\nPrompt:\n${prompt}`,
                },
              ],
            });

            for await (const part of stream) {
              const delta = part.choices[0]?.delta?.content || '';
              if (delta) {
                fullText += delta;
                subscriber.next({ data: JSON.stringify({ delta, done: false }) });
              }
            }
          }

          const savedRun = await this.prisma.aiRun.create({
            data: {
              tenantId,
              userId,
              prompt,
              completion: fullText.trim(),
              model: this.model,
              promptTokens: Math.ceil((prompt.length + contextText.length) / 4),
              completionTokens: Math.ceil(fullText.length / 4),
            },
          });

          subscriber.next({
            data: JSON.stringify({ delta: '', done: true, runId: savedRun.id }),
          });
          subscriber.complete();
        } catch (err) {
          subscriber.error(err);
        }
      })();
    });
  }
}
