import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { Transform } from 'class-transformer';

export class CreatePhotoDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsNotEmpty()
  @Transform(({ value }) => {
    if (Array.isArray(value)) return value as string[];

    if (typeof value === 'string' && value.trim() !== '') {
      return value
        .split(',')
        .map((tag) => tag.trim())
        .filter((tag) => tag !== '');
    }

    return [] as string[];
  })
  hashtags!: string[];
}
