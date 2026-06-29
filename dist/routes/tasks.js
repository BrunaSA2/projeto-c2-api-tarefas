"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// src/routes/tasks.ts
const express_1 = require("express");
const prisma_1 = __importDefault(require("../lib/prisma"));
const authenticate_1 = require("../middlewares/authenticate");
const tasks_schemas_1 = require("../schemas/tasks.schemas");
const zod_1 = require("zod");
const router = (0, express_1.Router)();
// Criar tarefa
router.post('/', authenticate_1.authenticate, async (req, res) => {
    try {
        const { title, description, projectId, completed } = tasks_schemas_1.createTaskSchema.parse(req.body);
        // Verificar se o projeto existe e pertence ao usuário
        const project = await prisma_1.default.project.findUnique({ where: { id: projectId } });
        if (!project) {
            return res.status(404).json({ error: 'Projeto não encontrado' });
        }
        if (project.userId !== req.user.id && req.user.role !== 'ADMIN') {
            return res.status(403).json({ error: 'Acesso negado a este projeto' });
        }
        const task = await prisma_1.default.task.create({
            data: { title, description, projectId, userId: req.user.id, completed: completed || false }
        });
        res.status(201).json(task);
    }
    catch (error) {
        if (error instanceof zod_1.ZodError) {
            return res.status(422).json({ errors: error.issues });
        }
        console.error(error);
        res.status(500).json({ error: 'Erro interno' });
    }
});
// Listar tarefas do usuário
router.get('/', authenticate_1.authenticate, async (req, res) => {
    const tasks = await prisma_1.default.task.findMany({
        where: { userId: req.user.id },
        include: { project: true }
    });
    res.json(tasks);
});
// Buscar tarefa por ID
router.get('/:id', authenticate_1.authenticate, async (req, res) => {
    const task = await prisma_1.default.task.findUnique({
        where: { id: req.params.id },
        include: { project: true }
    });
    if (!task) {
        return res.status(404).json({ error: 'Tarefa não encontrada' });
    }
    if (task.userId !== req.user.id && req.user.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Acesso negado' });
    }
    res.json(task);
});
// Atualizar tarefa
router.put('/:id', authenticate_1.authenticate, async (req, res) => {
    try {
        const task = await prisma_1.default.task.findUnique({ where: { id: req.params.id } });
        if (!task) {
            return res.status(404).json({ error: 'Tarefa não encontrada' });
        }
        if (task.userId !== req.user.id && req.user.role !== 'ADMIN') {
            return res.status(403).json({ error: 'Acesso negado' });
        }
        const data = tasks_schemas_1.updateTaskSchema.parse(req.body);
        const updated = await prisma_1.default.task.update({
            where: { id: req.params.id },
            data
        });
        res.json(updated);
    }
    catch (error) {
        if (error instanceof zod_1.ZodError) {
            return res.status(422).json({ errors: error.issues });
        }
        console.error(error);
        res.status(500).json({ error: 'Erro interno' });
    }
});
// Deletar tarefa
router.delete('/:id', authenticate_1.authenticate, async (req, res) => {
    const task = await prisma_1.default.task.findUnique({ where: { id: req.params.id } });
    if (!task) {
        return res.status(404).json({ error: 'Tarefa não encontrada' });
    }
    if (task.userId !== req.user.id && req.user.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Acesso negado' });
    }
    await prisma_1.default.task.delete({ where: { id: req.params.id } });
    res.status(204).send();
});
exports.default = router;
//# sourceMappingURL=tasks.js.map