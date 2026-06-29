"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// src/routes/projects.ts
const express_1 = require("express");
const prisma_1 = __importDefault(require("../lib/prisma"));
const authenticate_1 = require("../middlewares/authenticate");
const authorize_1 = require("../middlewares/authorize");
const projects_schemas_1 = require("../schemas/projects.schemas");
const zod_1 = require("zod");
const router = (0, express_1.Router)();
// Criar projeto (autenticado)
router.post('/', authenticate_1.authenticate, async (req, res) => {
    try {
        const { name, description } = projects_schemas_1.createProjectSchema.parse(req.body);
        const project = await prisma_1.default.project.create({
            data: { name, description, userId: req.user.id }
        });
        res.status(201).json(project);
    }
    catch (error) {
        if (error instanceof zod_1.ZodError) {
            return res.status(422).json({ errors: error.issues });
        }
        res.status(500).json({ error: 'Erro interno' });
    }
});
// Listar projetos (autenticado)
router.get('/', authenticate_1.authenticate, async (req, res) => {
    const projects = await prisma_1.default.project.findMany({
        where: { userId: req.user.id },
        include: { tasks: true }
    });
    res.json(projects);
});
// Listar todos os projetos (apenas ADMIN)
router.get('/all', authenticate_1.authenticate, (0, authorize_1.authorize)('ADMIN'), async (req, res) => {
    const projects = await prisma_1.default.project.findMany({
        include: { user: { select: { id: true, name: true, email: true } }, tasks: true }
    });
    res.json(projects);
});
// Buscar projeto por ID
router.get('/:id', authenticate_1.authenticate, async (req, res) => {
    const project = await prisma_1.default.project.findUnique({
        where: { id: req.params.id },
        include: { tasks: true }
    });
    if (!project) {
        return res.status(404).json({ error: 'Projeto não encontrado' });
    }
    // Verificar propriedade (só dono ou admin)
    if (project.userId !== req.user.id && req.user.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Acesso negado' });
    }
    res.json(project);
});
// Atualizar projeto (só dono ou admin)
router.put('/:id', authenticate_1.authenticate, async (req, res) => {
    try {
        const project = await prisma_1.default.project.findUnique({ where: { id: req.params.id } });
        if (!project) {
            return res.status(404).json({ error: 'Projeto não encontrado' });
        }
        if (project.userId !== req.user.id && req.user.role !== 'ADMIN') {
            return res.status(403).json({ error: 'Acesso negado' });
        }
        const data = projects_schemas_1.updateProjectSchema.parse(req.body);
        const updated = await prisma_1.default.project.update({
            where: { id: req.params.id },
            data
        });
        res.json(updated);
    }
    catch (error) {
        if (error instanceof zod_1.ZodError) {
            return res.status(422).json({ errors: error.issues });
        }
        res.status(500).json({ error: 'Erro interno' });
    }
});
// Deletar projeto (só dono ou admin)
router.delete('/:id', authenticate_1.authenticate, async (req, res) => {
    const project = await prisma_1.default.project.findUnique({ where: { id: req.params.id } });
    if (!project) {
        return res.status(404).json({ error: 'Projeto não encontrado' });
    }
    if (project.userId !== req.user.id && req.user.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Acesso negado' });
    }
    await prisma_1.default.project.delete({ where: { id: req.params.id } });
    res.status(204).send();
});
exports.default = router;
//# sourceMappingURL=projects.js.map