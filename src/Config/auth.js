import jwt from 'jsonwebtoken';
import { config } from './env.js';

export const authConfig = {
  generateToken: (payload) => {
    return jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn,
    });
  },

  generateRefreshToken: (payload) => {
    return jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.refreshExpiresIn,
    });
  },

  verifyToken: (token) => {
    try {
      return jwt.verify(token, config.jwt.secret);
    } catch (error) {
      throw new Error('Token inválido ou expirado');
    }
  },

  decodeToken: (token) => {
    return jwt.decode(token);
  },
};
