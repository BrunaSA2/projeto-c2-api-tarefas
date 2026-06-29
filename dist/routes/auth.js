"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// src/routes/auth.ts
const express_1 = require("express");
const prisma_1 = __importDefault(require("../lib/prisma"));
const auth_1 = require("../lib/auth");
const auth_schemas_1 = require("../schemas/auth.schemas");
const zod_1 = require("zod");
const authenticate_1 = require("../middlewares/authenticate");
const router = (0, express_1.Router)();
// Registrar usuário
router.post('/register', async (req, res) => {
    try {
        const { email, password, name } = auth_schemas_1.registerSchema.parse(req.body);
        const existingUser = await prisma_1.default.user.findUnique({ where: { email } });
        if (existingUser) {
            return res.status(422).json({ error: 'Email já cadastrado' });
        }
        const hashedPassword = await (0, auth_1.hashPassword)(password);
        const user = await prisma_1.default.user.create({
            data: { email, password: hashedPassword, name }
        });
        // Não enviar a senha na resposta
        const { password: _, ...userWithoutPassword } = user;
        res.status(201).json(userWithoutPassword);
    }
    catch (error) {
        if (error instanceof zod_1.ZodError) {
            return res.status(422).json({ errors: error.issues });
        }
        res.status(500).json({ error: 'Erro interno' });
    }
});
// Login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = auth_schemas_1.loginSchema.parse(req.body);
        const user = await prisma_1.default.user.findUnique({ where: { email } });
        if (!user) {
            return res.status(401).json({ error: 'Credenciais inválidas' });
        }
        const isValid = await (0, auth_1.verifyPassword)(password, user.password);
        if (!isValid) {
            return res.status(401).json({ error: 'Credenciais inválidas' });
        }
        const token = (0, auth_1.signToken)({ id: user.id, email: user.email, role: user.role });
        res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
    }
    catch (error) {
        if (error instanceof zod_1.ZodError) {
            return res.status(422).json({ errors: error.issues });
        }
        res.status(500).json({ error: 'Erro interno' });
    }
});
// Meus dados
router.get('/me', authenticate_1.authenticate, async (req, res) => {
    const userId = req.user?.id;
    if (!userId) {
        return res.status(401).json({ error: 'Usuário não autenticado' });
    }
    const user = await prisma_1.default.user.findUnique({
        where: { id: userId },
        select: { id: true, email: true, name: true, role: true, createdAt: true }
    });
    res.json(user);
});
exports.default = router;
//# sourceMappingURL=auth.js.map