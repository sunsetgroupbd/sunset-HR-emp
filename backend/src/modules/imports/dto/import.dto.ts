import { IsEnum, IsNotEmpty, IsOptional } from 'class-validator';

export enum ImportCommitMode {
  ALL_OR_NOTHING = 'ALL_OR_NOTHING',
  VALID_ONLY = 'VALID_ONLY',
}

export class CommitImportDto {
  @IsEnum(ImportCommitMode)
  @IsNotEmpty()
  mode!: ImportCommitMode;

  @IsOptional()
  mappingOverrides?: Record<string, string>;

  @IsOptional()
  autoCreateLookups?: boolean;
}
