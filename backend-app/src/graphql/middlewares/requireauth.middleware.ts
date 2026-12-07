import { Request, Response, NextFunction } from 'express'

/**
 * Rejects the request when `currentUser` could not identify a valid token.
 * `currentUser` only reads the token, it never blocks, so the REST routes
 * need this guard to avoid being public.
 */
export const requireAuth = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!req.currentUser) {
    return res.status(401).json({ error: 'No autorizado' })
  }
  next()
}
