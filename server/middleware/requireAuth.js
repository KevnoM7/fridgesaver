const jwt = require('jsonwebtoken');

function requireAuth(jwtSecret) {
  return (req, res, next) => {
    try {
      const match = /^Bearer\s+(\S+)$/i.exec(req.get('authorization') || '');
      if (!match) return res.status(401).json({ message: 'Sign in to continue.' });
      const payload = jwt.verify(match[1], jwtSecret, { algorithms: ['HS256'] });
      if (typeof payload.sub !== 'string' || !/^[a-f\d]{24}$/i.test(payload.sub)) {
        return res.status(401).json({ message: 'Invalid session. Please sign in again.' });
      }
      req.userId = payload.sub;
    } catch {
      return res.status(401).json({ message: 'Invalid or expired session. Please sign in again.' });
    }
    return next();
  };
}

module.exports = requireAuth;
