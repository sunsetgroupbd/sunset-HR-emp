import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsNumberString,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { EmploymentType } from '../../../common/enums';

export class CreateEmployeeDto {
  // Employee ID (employeeCode). Optional on create: left blank, one is generated (EMP-0001).
  @IsString()
  @IsOptional()
  @MaxLength(30)
  @Matches(/^[A-Za-z0-9][A-Za-z0-9\-\/_.]*$/, {
    message: "Employee ID may contain only letters, numbers and - / _ .",
  })
  employeeCode?: string;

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
  @IsOptional()
  recruitmentDate?: string;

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
  // Employee ID (employeeCode). Editable; must stay unique.
  @IsString()
  @IsOptional()
  @MaxLength(30)
  @Matches(/^[A-Za-z0-9][A-Za-z0-9\-\/_.]*$/, {
    message: "Employee ID may contain only letters, numbers and - / _ .",
  })
  employeeCode?: string;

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
