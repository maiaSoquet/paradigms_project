import { Role, Package } from '@prisma/client';
import { IsEmail, MinLength, IsNotEmpty } from 'class-validator';

export class RegisterDto {
  @IsEmail({}, { message: 'Invalid email format' })
  email!: string;

  @MinLength(6, { message: 'Password must be at least 6 characters long' })
  password!: string;

  @IsNotEmpty({ message: 'Full name is required' }) // ✅ Sécurise la propriété pour le Whitelist Pipe
  name!: string;

  role?: Role;

  package!: Package;
}
