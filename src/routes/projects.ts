 // src/routes/projects.ts
import { Router } from 'express'
import prisma from '../lib/prisma'
import { authenticate } from '../middlewares/authenticate'
import { authorize } from '../middlewares/authorize'
import { createProjectSchema, updateProjectSchema } from '../schemas/projects.schemas'
import { ZodError } from 'zod'

const router = Router()

// Criar projeto (autenticado)
router.post('/', authenticate, async (req, res) => {
  try {
    const { name, description } = createProjectSchema.parse(req.body)
    const project = await prisma.project.create({
      data: { name, description, userId: (req.user as any).id }
    })
    res.status(201).json(project)
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(422).json({ errors: error.issues })
    }
    res.status(500).json({ error: 'Erro interno' })
  }
})

// Listar projetos (autenticado)
router.get('/', authenticate, async (req, res) => {
  const projects = await prisma.project.findMany({
    where: { userId: (req.user as any).id },
    include: { tasks: true }
  })
  res.json(projects)
})

// Listar todos os projetos (apenas ADMIN)
router.get('/all', authenticate, authorize('ADMIN'), async (req, res) => {
  const projects = await prisma.project.findMany({
    include: { user: { select: { id: true, name: true, email: true } }, tasks: true }
  })
  res.json(projects)
})

// Buscar projeto por ID
router.get('/:id', authenticate, async (req, res) => {
  const project = await prisma.project.findUnique({
    where: { id: req.params.id },
    include: { tasks: true }
  })
  
  if (!project) {
    return res.status(404).json({ error: 'Projeto não encontrado' })
  }
  
  // Verificar propriedade (só dono ou admin)
  if (project.userId !== (req.user as any).id && (req.user as any).role !== 'ADMIN') {
    return res.status(403).json({ error: 'Acesso negado' })
  }
  
  res.json(project)
})

// Atualizar projeto (só dono ou admin)
router.put('/:id', authenticate, async (req, res) => {
  try {
    const project = await prisma.project.findUnique({ where: { id: req.params.id } })
    if (!project) {
      return res.status(404).json({ error: 'Projeto não encontrado' })
    }
    
    if (project.userId !== (req.user as any).id && (req.user as any).role !== 'ADMIN') {
      return res.status(403).json({ error: 'Acesso negado' })
    }

    const data = updateProjectSchema.parse(req.body)
    const updated = await prisma.project.update({
      where: { id: req.params.id },
      data
    })
    res.json(updated)
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(422).json({ errors: error.issues })
    }
    res.status(500).json({ error: 'Erro interno' })
  }
})

// Deletar projeto (só dono ou admin)
router.delete('/:id', authenticate, async (req, res) => {
  const project = await prisma.project.findUnique({ where: { id: req.params.id } })
  if (!project) {
    return res.status(404).json({ error: 'Projeto não encontrado' })
  }
  
  if (project.userId !== (req.user as any).id && (req.user as any).role !== 'ADMIN') {
    return res.status(403).json({ error: 'Acesso negado' })
  }

  await prisma.project.delete({ where: { id: req.params.id } })
  res.status(204).send()
})

export default router
