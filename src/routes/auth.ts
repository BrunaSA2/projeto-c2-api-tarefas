// src/routes/auth.ts
import { Router } from 'express'
import prisma from '../lib/prisma'
import { hashPassword, verifyPassword, signToken } from '../lib/auth'
import { registerSchema, loginSchema } from '../schemas/auth.schemas'
import { ZodError } from 'zod'
import { authenticate } from '../middlewares/authenticate'

const router = Router()

// Registrar usuário
router.post('/register', async (req, res) => {
  try {
    const { email, password, name } = registerSchema.parse(req.body)
    
    const existingUser = await prisma.user.findUnique({ where: { email } })
    if (existingUser) {
      return res.status(422).json({ error: 'Email já cadastrado' })
    }

    const hashedPassword = await hashPassword(password)
    const user = await prisma.user.create({
      data: { email, password: hashedPassword, name }
    })

    // Não enviar a senha na resposta
    const { password: _, ...userWithoutPassword } = user
    res.status(201).json(userWithoutPassword)
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(422).json({ errors: error.issues })
    }
    res.status(500).json({ error: 'Erro interno' })
  }
})

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = loginSchema.parse(req.body)
    
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) {
      return res.status(401).json({ error: 'Credenciais inválidas' })
    }

    const isValid = await verifyPassword(password, user.password)
    if (!isValid) {
      return res.status(401).json({ error: 'Credenciais inválidas' })
    }

    const token = signToken({ id: user.id, email: user.email, role: user.role })
    res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } })
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(422).json({ errors: error.issues })
    }
    res.status(500).json({ error: 'Erro interno' })
  }
})

// Meus dados
router.get('/me', authenticate, async (req, res) => {
  const userId = (req.user as { id: string } | undefined)?.id
  if (!userId) {
    return res.status(401).json({ error: 'Usuário não autenticado' })
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, role: true, createdAt: true }
  })
  res.json(user)
})

export default router 
