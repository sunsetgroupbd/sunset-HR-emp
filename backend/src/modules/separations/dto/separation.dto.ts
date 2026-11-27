import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumberString,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { SeparationType, ClearanceStatus } from '../../../common/enums';

export class CreateSeparationDto {
  @IsUUID()
  @IsNotEmpty()
  employeeId!: string;

  @IsDateString()
  @IsNotEmpty()
  resignationDate!: string;

  @IsDateString()
  @IsNotEmpty()
  lastWorkingDate!: string;

  @IsEnum(SeparationType)
  @IsNotEmpty()
  separationType!: SeparationType;

  @IsUUID()
  @IsNotEmpty()
  reasonCategoryId!: string;

  @IsString()
  @IsOptional()
  reasonDetail?: string;

  @IsBoolean()
  @IsOptional()
  rehireEligible?: boolean = true;

  @IsEnum(ClearanceStatus)
  @IsOptional()
  clearanceStatus?: ClearanceStatus = ClearanceStatus.PENDING;

  @IsNumberString()
  @IsOptional()
  finalSettlementAmount?: string;

  @IsDateString()
  @IsOptional()
  settlementDate?: string;

  @IsBoolean()
  @IsOptional()
  exitInterviewDone?: boolean = false;

  @IsString()
  @IsOptional()
  remarks?: string;
}

export class UpdateSeparationDto {
  @IsDateString()
  @IsOptional()
  resignationDate?: string;

  @IsDateString()
  @IsOptional()
  lastWorkingDate?: string;

  @IsEnum(SeparationType)
  @IsOptional()
  separationType?: SeparationType;

  @IsUUID()
  @IsOptional()
  reasonCategoryId?: string;

  @IsString()
  @IsOptional()
  reasonDetail?: string;

  @IsBoolean()
  @IsOptional()
  rehireEligible?: boolean;

  @IsEnum(ClearanceStatus)
  @IsOptional()
  clearanceStatus?: ClearanceStatus;

  @IsNumberString()
  @IsOptional()
  finalSettlementAmount?: string;

  @IsDateString()
  @IsOptional()
  settlementDate?: string;

  @IsBoolean()
  @IsOptional()
  exitInterviewDone?: boolean;

  @IsString()
  @IsOptional()
  remarks?: string;
}
