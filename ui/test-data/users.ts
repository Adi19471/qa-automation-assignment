import { env } from '../../config/env';

/** Practice accounts listed on the saucedemo login page. They all use the same password. */
export const Users = {
  standard: 'standard_user',
  lockedOut: 'locked_out_user',
  performanceGlitch: 'performance_glitch_user',
} as const;

export const PASSWORD = env.password;

export const LoginErrors = {
  lockedOut: 'Epic sadface: Sorry, this user has been locked out.',
  invalidCredentials: 'Epic sadface: Username and password do not match any user in this service',
} as const;
