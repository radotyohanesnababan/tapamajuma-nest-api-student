import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

// Bentuk isi token — slug disimpan di payload supaya /auth/me
// tahu mau konek ke DB tenant mana tanpa header tambahan
export interface JwtPayload { sub: number; slug: string; role: string; }

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET!, // sama dengan yang dipakai signing
    });
  }
  // Dipanggil setelah token valid — hasilnya jadi req.user
  validate(payload: JwtPayload) { return payload; }
}