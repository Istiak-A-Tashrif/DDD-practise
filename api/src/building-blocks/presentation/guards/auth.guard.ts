import { Injectable, CanActivate, ExecutionContext, UnauthorizedException, Inject } from '@nestjs/common';
import { TokenValidationApiToken, TokenValidationApi } from '../../../modules/identity-access/contracts';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    @Inject(TokenValidationApiToken)
    private readonly tokenValidationApi: TokenValidationApi
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid Authorization header');
    }

    const token = authHeader.split(' ')[1];

    const result = await this.tokenValidationApi.Validate(token);

    if (result.isFailure) {
      throw new UnauthorizedException(result.error?.message || 'Invalid token');
    }

    // Attach validated principal to the request object safely
    request.user = {
      id: result.value.UserId,
      role: result.value.Role,
      permissions: result.value.Permissions,
      sessionId: result.value.SessionId
    };

    return true;
  }
}
