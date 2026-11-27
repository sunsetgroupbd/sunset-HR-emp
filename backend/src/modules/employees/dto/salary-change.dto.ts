import { IsDateString, IsEnum, IsNotEmpty, IsNumberString, IsOptional, IsString, IsUUID } from 'class-validator';
import { SalaryChangeType } from '../../../common/enums';

export class SalaryChangeDto {
  @IsDateString()
  @IsNotEmpty()
  effectiveDate!: string;

  @IsNumberString()
  @IsNotEmpty()
  salary!: string;

  @IsUUID()
  @IsOptional()
  designationId?: string;

  @IsUUID()
  @IsOptional()
  departmentId?: string;

  @IsEnum(SalaryChangeType)
  @IsNotEmpty()
  changeType!: SalaryChangeType;

  @IsString()
  @IsOptional()
  remarks?: string;
}
