import {
  Controller,
  Post,
  Patch,
  Body,
  UseInterceptors,
  UploadedFile,
  UseGuards,
  Req,
  Delete,
  Param,
  Get,
  Query,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreatePhotoDto } from './dto/create-photo.dto';
import { PhotosService } from './photos.service';
import { Request } from 'express';
import { LoggerInterceptor } from '../common/interceptors/logger.interceptor';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

interface AuthenticatedRequest extends Request {
  user: {
    userId: number;
    email: string;
    role: string;
    package: string;
  };
}

@Controller('photos')
@UseInterceptors(LoggerInterceptor)
export class PhotosController {
  constructor(private readonly photosService: PhotosService) {}

  @Get()
  async findAll(
    @Req() req: any, 
    @Query('search') search?: string,
  ): Promise<any[]> {
    // If a token is present, Passport populates req.user. We extract it safely
    const userId = req.user?.userId ? Number(req.user.userId) : undefined;
    
    // We pass the optional userId to the service
    return await this.photosService.findAll(search, userId, req.user?.role);
  }

  @UseGuards(JwtAuthGuard)
  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads',
        filename: (req, file, cb) => {
          const randomName = Array(32)
            .fill(null)
            .map(() => Math.round(Math.random() * 16).toString(16))
            .join('');
          return cb(null, `${randomName}${file.originalname}`);
        },
      }),
    }),
  )
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: CreatePhotoDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.photosService.create(
      {
        title: body.title,
        description: body.description ?? '',
        hashtags: body.hashtags ?? [],
        url: file.path,
        userId: req.user.userId,
      },
      req.user.package,
    );
  }

  @UseGuards(JwtAuthGuard) // Blindé : Seuls les connectés entrent ici
  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
    @Body() body: { description?: string; hashtags: string[] },
  ) {
    return this.photosService.updateMetadata(
      Number(id),
      req.user.userId,
      req.user.role,
      body,
    );
  }
  

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'USER')
  @Delete(':id')
  async remove(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.photosService.delete(
      Number(id),
      req.user.userId,
      req.user.role,
    );
  }
}
