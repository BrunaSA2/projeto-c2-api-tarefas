// src/routes/tasks.ts
import { Router, Request } from 'express'
import prisma from '../lib/prisma'
import { authenticate } from '../middlewares/authenticate'
import { createTaskSchema, updateTaskSchema } from '../schemas/tasks.schemas'
import { ZodError } from 'zod'

interface AuthenticatedRequest extends Request {
  user?: {
    id?: string
    role: string
  }
}

const router = Router()

// Criar tarefa
router.post('/', authenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const { title, description, projectId, completed } = createTaskSchema.parse(req.body)
    
    // Verificar se o projeto existe e pertence ao usuário
    const project = await prisma.project.findUnique({ where: { id: projectId } })
    if (!project) {
      return res.status(404).json({ error: 'Projeto não encontrado' })
    }
    if (project.userId !== req.user!.id && req.user!.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Acesso negado a este projeto' })
    }

    const task = await prisma.task.create({
      data: { title, description, projectId, userId: req.user!.id, completed: completed || false }
    })
    res.status(201).json(task)
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(422).json({ errors: error.issues })
    }
    console.error(error)
    res.status(500).json({ error: 'Erro interno' })
  }
})

// Listar tarefas do usuário
router.get('/', authenticate, async (req: AuthenticatedRequest, res) => {
  const tasks = await prisma.task.findMany({
    where: { userId: req.user!.id },
    include: { project: true }
  })
  res.json(tasks)
})

// Buscar tarefa por ID
router.get('/:id', authenticate, async (req: AuthenticatedRequest, res) => {
  const task = await prisma.task.findUnique({
    where: { id: req.params.id },
    include: { project: true }
  })
  
  if (!task) {
    return res.status(404).json({ error: 'Tarefa não encontrada' })
  }
  
  if (task.userId !== req.user!.id && req.user!.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Acesso negado' })
  }
  
  res.json(task)
})

// Atualizar tarefa
router.put('/:id', authenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const task = await prisma.task.findUnique({ where: { id: req.params.id } })
    if (!task) {
      return res.status(404).json({ error: 'Tarefa não encontrada' })
    }
    
    if (task.userId !== req.user!.id && req.user!.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Acesso negado' })
    }

    const data = updateTaskSchema.parse(req.body)
    const updated = await prisma.task.update({
      where: { id: req.params.id },
      data
    })
    res.json(updated)
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(422).json({ errors: error.issues })
    }
    console.error(error)
    res.status(500).json({ error: 'Erro interno' })
  }
})

// Deletar tarefa
router.delete('/:id', authenticate, async (req: AuthenticatedRequest, res) => {
  const task = await prisma.task.findUnique({ where: { id: req.params.id } })
  if (!task) {
    return res.status(404).json({ error: 'Tarefa não encontrada' })
  }
  
  if (task.userId !== req.user!.id && req.user!.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Acesso negado' })
  }

  await prisma.task.delete({ where: { id: req.params.id } })
  res.status(204).send()
})

export default router
