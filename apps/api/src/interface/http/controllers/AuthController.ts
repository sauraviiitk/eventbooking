import type { LoginRequest, RegisterRequest } from '@event-booking/contracts';
import type { RequestHandler } from 'express';
import type { LoginUser } from '@/application/auth/LoginUser';
import type { RegisterUser } from '@/application/auth/RegisterUser';
import { validated } from '../middleware/validate';
import { toAuthResponse } from '../presenters';

/** Translates HTTP to a use-case call and back; holds no business rules. */
export class AuthController {
  constructor(
    private readonly registerUser: RegisterUser,
    private readonly loginUser: LoginUser,
  ) {}

  register: RequestHandler = async (req, res) => {
    const result = await this.registerUser.execute(validated<RegisterRequest>(req, 'body'));
    res.status(201).json(toAuthResponse(result));
  };

  login: RequestHandler = async (req, res) => {
    const result = await this.loginUser.execute(validated<LoginRequest>(req, 'body'));
    res.status(200).json(toAuthResponse(result));
  };
}
