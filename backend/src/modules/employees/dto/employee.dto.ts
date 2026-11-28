import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsNumberString,
  IsOptional,
  IsString,
  IsUUID,
  ValidateIf,
} from 'class-validator';
import { EmploymentType } from '../../../common/enums';

export class CreateEmployeeDto {
  @IsString()
  @IsNotEmpty()
  fullName!: string;

  @IsString()
  @IsNotEmpty()
  phone!: string;

  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @IsString()
  @IsOptional()
  nid?: string;

  @IsString()
  @IsOptional()
  address?: string;

  @IsString()
  @IsOptional()
  emergencyContactName?: string;

  @IsString()
  @IsOptional()
  emergencyContactPhone?: string;

  @IsUUID()
  @IsNotEmpty()
  departmentId!: string;

  @IsUUID()
  @IsNotEmpty()
  designationId!: string;

  @IsUUID()
  @IsOptional()
  managerId?: string;

  @IsString()
  @IsOptional()
  grade?: string;

  @IsEnum(EmploymentType)
  @IsNotEmpty()
  employmentType!: EmploymentType;

  @IsDateString()
  @IsNotEmpty()
  recruitmentDate!: string;

  @IsDateString()
  @IsNotEmpty()
  joiningDate!: string;

  @IsDateString()
  @IsOptional()
  probationEndDate?: string;

  @IsDateString()
  @IsOptional()
  confirmationDate?: string;

  @IsDateString()
  @IsOptional()
  contractEndDate?: string;

  @IsDateString()
  @IsOptional()
  exitDate?: string;

  @IsNumberString()
  @IsNotEmpty()
  currentSalary!: string;

  @IsString()
  @IsOptional()
  bankName?: string;

  @IsString()
  @IsOptional()
  bankAccountNo?: string;

  @IsUUID()
  @IsOptional()
  rehireOfId?: string;

  @IsString()
  @IsOptional()
  rehireOverrideRemark?: string;
}

export class UpdateEmployeeDto {
  @IsString()
  @IsOptional()
  fullName?: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  nid?: string;

  @IsString()
  @IsOptional()
  address?: string;

  @IsString()
  @IsOptional()
  emergencyContactName?: string;

  @IsString()
  @IsOptional()
  emergencyContactPhone?: string;

  @IsUUID()
  @IsOptional()
  departmentId?: string;

  @IsUUID()
  @IsOptional()
  designationId?: string;

  @IsUUID()
  @IsOptional()
  managerId?: string;

  @IsString()
  @IsOptional()
  grade?: string;

  @IsEnum(EmploymentType)
  @IsOptional()
  employmentType?: EmploymentType;

  @IsDateString()
  @IsOptional()
  recruitmentDate?: string;

  @IsDateString()
  @IsOptional()
  joiningDate?: string;

  @IsDateString()
  @IsOptional()
  probationEndDate?: string;

  @IsDateString()
  @IsOptional()
  confirmationDate?: string;

  @IsDateString()
  @IsOptional()
  contractEndDate?: string;

  @IsDateString()
  @IsOptional()
  exitDate?: string;

  @IsNumberString()
  @IsOptional()
  currentSalary?: string;

  @IsString()
  @IsOptional()
  bankName?: string;

  @IsString()
  @IsOptional()
  bankAccountNo?: string;
}
