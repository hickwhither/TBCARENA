import express from 'express';
import jwt from 'jsonwebtoken';
import * as client from 'openid-client';
import User from '../models/User.js';

const router = express.Router();
const isProd = process.env.NODE_ENV === 'production';
const CLIENT_URL = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');

const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProd,
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

let oidcConfigPromise = null;
function getOidcConfig() {
  if (!oidcConfigPromise) {
    oidcConfigPromise = client.discovery(
      new URL(process.env.CF_ISSUER),
      process.env.CF_CLIENT_ID,
      process.env.CF_CLIENT_SECRET
    );
  }
  return oidcConfigPromise;
}

// 1. Start login: Redirect to Codeforces
router.get('/codeforces', async (req, res) => {
  try {
    const config = await getOidcConfig();
    const state = client.randomState();
    const codeVerifier = client.randomPKCECodeVerifier();
    const codeChallenge = await client.calculatePKCECodeChallenge(codeVerifier);

    res.cookie('oidc_tx', JSON.stringify({ state, codeVerifier }), {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      maxAge: 5 * 60 * 1000, // 5 minutes
    });

    const redirectTo = client.buildAuthorizationUrl(config, {
      redirect_uri: process.env.CF_REDIRECT_URI,
      scope: 'openid profile',
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });

    res.redirect(redirectTo.href);
  } catch (err) {
    console.error('OIDC Init Error:', err);
    res.status(500).json({ error: 'Failed to initialize Codeforces login' });
  }
});

// 2. Callback from Codeforces
router.get('/codeforces/callback', async (req, res) => {
  try {
    const rawTx = req.cookies.oidc_tx;
    if (!rawTx) {
      return res.redirect(`${CLIENT_URL}/?auth_error=session_expired`);
    }

    const { state, codeVerifier } = JSON.parse(rawTx);
    res.clearCookie('oidc_tx');

    const config = await getOidcConfig();
    const currentUrl = new URL(`${req.protocol}://${req.get('host')}${req.originalUrl}`);

    const tokens = await client.authorizationCodeGrant(config, currentUrl, {
      pkceCodeVerifier: codeVerifier,
      expectedState: state,
    });

    const claims = tokens.claims();
    const cfSub = claims.sub;
    const handle = claims.handle || claims.preferred_username || claims.name || cfSub;
    const avatar = claims.picture || claims.avatar || null;
    const cfRating = typeof claims.rating === 'number' ? claims.rating : 0;
    const initialRating = cfRating === 0 ? 800 : cfRating;

    let user = await User.findOne({ where: { cfSub } });
    if (!user) {
      user = await User.create({ cfSub, handle, avatar, rating: initialRating });
    } else {
      await user.update({
        handle,
        avatar,
        ...(user.rating == null || user.rating === 0 ? { rating: initialRating } : {}),
      });
    }

    const appToken = jwt.sign(
      { userId: user.id, handle: user.handle },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.cookie('token', appToken, SESSION_COOKIE_OPTIONS);
    res.redirect(CLIENT_URL);
  } catch (err) {
    console.error('OIDC Callback Error:', err);
    res.redirect(`${CLIENT_URL}/?auth_error=codeforces_auth_failed`);
  }
});

// 3. Logout
router.post('/logout', (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
  });
  res.json({ message: 'Logged out' });
});

export default router;