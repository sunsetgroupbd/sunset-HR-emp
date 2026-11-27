import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateReasonCategoryDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsBoolean()
  @IsOptional()
  isVoluntary?: boolean;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class UpdateReasonCategoryDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsBoolean()
  @IsOptional()
  isVoluntary?: boolean;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
