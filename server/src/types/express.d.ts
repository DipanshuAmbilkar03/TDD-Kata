import type { PublicUser } from './models';

declare global {
  namespace Express {
    interface Request {
      user?: PublicUser;
      auth?: {
        tokenId?: string;
      };
    }
  }
}

export {};
