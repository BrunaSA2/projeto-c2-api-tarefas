 // src/middlewares/authenticate.ts
import { Request, Response, NextFunction } from 'express'
import { verifyToken } from '../lib/auth'

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token não fornecido' })
  }

  const token = authHeader.substring(7)
  try {
    const payload = verifyToken(token)
    req.user = payload
    next()
  } catch (err) {
    return res.status(401).json({ error: 'Token inválido' })
  }
}
