import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import * as argon2 from 'argon2';
import * as crypto from 'crypto';
import { Response } from 'express';
import { LoginDto, ChangePasswordDto } from './dto/auth.dto';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MINUTES = 15;

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private auditService: AuditService,
  ) {}

  async login(dto: LoginDto, res: Response, ipAddress?: string, userAgent?: string) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { department: { select: { id: true, name: true } } },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.isActive) {
      throw new ForbiddenException('Account is inactive. Please contact your administrator.');
    }

    // Check account lockout
    const now = new Date();
    if (user.lockedUntil && user.lockedUntil > now) {
      const remainingMinutes = Math.ceil((user.lockedUntil.getTime() - now.getTime()) / (60 * 1000));
      throw new ForbiddenException(`Account is locked due to too many failed attempts. Try again in ${remainingMinutes} minute(s).`);
    }

    // Verify password with argon2
    const isPasswordValid = await argon2.verify(user.passwordHash, dto.password);
    if (!isPasswordValid) {
      const attempts = user.failedLoginAttempts + 1;
      const willLock = attempts >= MAX_FAILED_ATTEMPTS;
      const lockedUntil = willLock ? new Date(now.getTime() + LOCKOUT_DURATION_MINUTES * 60 * 1000) : null;

      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: attempts,
          lockedUntil,
        },
      });

      await this.auditService.log({
        userId: user.id,
        action: 'LOGIN_FAILED',
        entity: 'User',
        entityId: user.id,
        ipAddress,
        userAgent,
      });

      if (willLock) {
        throw new ForbiddenException(`Account locked for ${LOCKOUT_DURATION_MINUTES} minutes due to ${attempts} failed attempts.`);
      }

      throw new UnauthorizedException('Invalid email or password');
    }

    // Reset failed attempts on successful login
    if (user.failedLoginAttempts > 0 || user.lockedUntil) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: 0,
          lockedUntil: null,
        },
      });
    }

    // Issue tokens
    const { accessToken, refreshToken, rawRefreshToken } = await this.generateTokens(user);

    // Store hashed refresh token in DB
    const refreshTokenHash = this.hashToken(rawRefreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: refreshTokenHash,
        expiresAt,
      },
    });

    // Set httpOnly cookies
    this.setAuthCookies(res, accessToken, rawRefreshToken);

    await this.auditService.log({
      userId: user.id,
      action: 'LOGIN_SUCCESS',
      entity: 'User',
      entityId: user.id,
      ipAddress,
      userAgent,
    });

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        departmentId: user.departmentId,
      },
    };
  }

  async refresh(refreshTokenRaw: string | undefined, res: Response) {
    if (!refreshTokenRaw) {
      throw new UnauthorizedException('Refresh token missing');
    }

    let payload: any;
    try {
      payload = await this.jwtService.verifyAsync(refreshTokenRaw, {
        secret: process.env.JWT_REFRESH_SECRET || 'hr_refresh_secret_change_in_production_min_32_chars_long',
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const tokenHash = this.hashToken(refreshTokenRaw);
    const storedToken = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!storedToken || storedToken.revoked || storedToken.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token revoked or expired');
    }

    if (!storedToken.user.isActive) {
      throw new ForbiddenException('User is inactive');
    }

    // Rotate: revoke old token
    await this.prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: { revoked: true },
    });

    // Generate new tokens
    const { accessToken, rawRefreshToken: newRawRefresh } = await this.generateTokens(storedToken.user);

    const newHash = this.hashToken(newRawRefresh);
    const newExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await this.prisma.refreshToken.create({
      data: {
        userId: storedToken.user.id,
        tokenHash: newHash,
        expiresAt: newExpiresAt,
      },
    });

    this.setAuthCookies(res, accessToken, newRawRefresh);

    return {
      user: {
        id: storedToken.user.id,
        name: storedToken.user.name,
        email: storedToken.user.email,
        role: storedToken.user.role,
        departmentId: storedToken.user.departmentId,
      },
    };
  }

  async logout(refreshTokenRaw: string | undefined, res: Response, userId?: string) {
    if (refreshTokenRaw) {
      const tokenHash = this.hashToken(refreshTokenRaw);
      await this.prisma.refreshToken.updateMany({
        where: { tokenHash },
        data: { revoked: true },
      });
    }

    this.clearAuthCookies(res);

    if (userId) {
      await this.auditService.log({
        userId,
        action: 'LOGOUT',
        entity: 'User',
        entityId: userId,
      });
    }

    return { message: 'Logged out successfully' };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const isValid = await argon2.verify(user.passwordHash, dto.currentPassword);
    if (!isValid) {
      throw new BadRequestException('Current password does not match');
    }

    const newPasswordHash = await argon2.hash(dto.newPassword);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newPasswordHash },
    });

    // Revoke all refresh tokens for this user on password change
    await this.prisma.refreshToken.updateMany({
      where: { userId },
      data: { revoked: true },
    });

    await this.auditService.log({
      userId,
      action: 'CHANGE_PASSWORD',
      entity: 'User',
      entityId: userId,
    });

    return { message: 'Password changed successfully' };
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        departmentId: true,
      },
    });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    return user;
  }

  private async generateTokens(user: { id: string; name: string; email: string; role: string; departmentId?: string | null }) {
    const payload = {
      sub: user.id,
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      departmentId: user.departmentId,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: process.env.JWT_ACCESS_SECRET || 'hr_access_secret_change_in_production_min_32_chars_long',
      expiresIn: '15m',
    });

    const rawRefreshToken = await this.jwtService.signAsync(
      { sub: user.id, tokenType: 'refresh', nonce: crypto.randomUUID() },
      {
        secret: process.env.JWT_REFRESH_SECRET || 'hr_refresh_secret_change_in_production_min_32_chars_long',
        expiresIn: '7d',
      },
    );

    return { accessToken, refreshToken: rawRefreshToken, rawRefreshToken };
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private setAuthCookies(res: Response, accessToken: string, refreshToken: string) {
    const domain = process.env.COOKIE_DOMAIN ? process.env.COOKIE_DOMAIN : undefined;
    const isProduction = process.env.NODE_ENV === 'production';

    res.cookie('hr_access', accessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      domain,
      maxAge: 15 * 60 * 1000, // 15 min
      path: '/',
    });

    res.cookie('hr_refresh', refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      domain,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/',
    });
  }

  private clearAuthCookies(res: Response) {
    const domain = process.env.COOKIE_DOMAIN ? process.env.COOKIE_DOMAIN : undefined;
    res.clearCookie('hr_access', { path: '/', domain });
    res.clearCookie('hr_refresh', { path: '/', domain });
  }
}
