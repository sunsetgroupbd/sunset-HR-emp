import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Res,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { ImportsService } from './imports.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/enums';
import { CommitImportDto } from './dto/import.dto';

@Controller('imports')
export class ImportsController {
  constructor(private readonly importsService: ImportsService) {}

  @Get('templates/:type')
  @Roles(UserRole.ADMIN, UserRole.HR)
  getTemplate(@Param('type') type: string, @Res() res: Response) {
    return this.importsService.generateTemplate(type, res);
  }

  @Post(':type/preview')
  @Roles(UserRole.ADMIN, UserRole.HR)
  @UseInterceptors(FileInterceptor('file'))
  preview(
    @Param('type') type: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.importsService.preview(type, file, user);
  }

  @Post(':batchId/commit')
  @Roles(UserRole.ADMIN, UserRole.HR)
  commit(
    @Param('batchId') batchId: string,
    @Body() dto: CommitImportDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.importsService.commit(batchId, dto, user);
  }

  @Get(':batchId/errors')
  @Roles(UserRole.ADMIN, UserRole.HR)
  getErrors(@Param('batchId') batchId: string, @Res() res: Response) {
    return this.importsService.exportErrors(batchId, res);
  }
}
