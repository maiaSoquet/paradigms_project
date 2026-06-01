import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { PrismaService } from '../../prisma.service';
import { Request } from 'express';

interface RequestWithUser extends Request {
  user?: {
    id: number;
    email: string;
  };
}

@Injectable()
export class LoggerInterceptor implements NestInterceptor {
  constructor(private prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();

    const method = request.method;
    const url = request.url;
    const body = request.body as Record<string, unknown>;
    const user = request.user;

    return next.handle().pipe(
      tap({
        next: (data: unknown) => {
          this.saveLog(method, url, body, user?.id).catch((err) =>
            console.error(err),
          );
          return data;
        },
      }),
    );
  }

  private async saveLog(
    method: string,
    url: string,
    body: any,
    userId?: number,
  ) {
    try {
      await this.prisma.log.create({
        data: {
          action: `${method} ${url}`,
          userId: userId || null,
          details: JSON.stringify(body),
        },
      });
      console.log(`LOG: Action ${method} ${url} logged.`);
    } catch (error) {
      console.error('error while logging', error);
    }
  }
}
