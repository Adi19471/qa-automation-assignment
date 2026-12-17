import { LoginErrors, PASSWORD, Users } from './users';

export interface LoginCase {
  title: string;
  username: string;
  password: string;
  /** The error the login page should show. Leave it out when the login should succeed. */
  expectedError?: string;
}

/** Each entry runs the data-driven login test once. Add a row to add a scenario. */
export const loginCases: readonly LoginCase[] = [
  {
    title: 'standard_user reaches the product list',
    username: Users.standard,
    password: PASSWORD,
  },
  {
    title: 'locked_out_user sees the locked-out error',
    username: Users.lockedOut,
    password: PASSWORD,
    expectedError: LoginErrors.lockedOut,
  },
  {
    title: 'a wrong password shows the invalid-credentials error',
    username: Users.standard,
    password: 'wrong_password',
    expectedError: LoginErrors.invalidCredentials,
  },
];
