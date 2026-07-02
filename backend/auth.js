const jwt = require('jsonwebtoken');

function createAuthHelpers(secret) {
  if (!secret) {
    throw new Error('JWT_SECRET is required');
  }

  function signToken(user) {
    return jwt.sign({ sub: user.id, username: user.username, email: user.email, name: user.name }, secret, { expiresIn: '7d' });
  }

  function verifyToken(token) {
    return jwt.verify(token, secret);
  }

  function authRequired(req, res, next) {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      return res.status(401).json({ error: 'Missing bearer token' });
    }

    try {
      req.auth = verifyToken(token);
      next();
    } catch (error) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
  }

  return { signToken, verifyToken, authRequired };
}

module.exports = { createAuthHelpers };