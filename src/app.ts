// src/app.ts
import express from 'express'
import authRoutes from './routes/auth'
import projectRoutes from './routes/projects'
import taskRoutes from './routes/tasks'

export const createApp = () => {
  const app = express()
  app.use(express.json())
  
  app.use('/auth', authRoutes)
  app.use('/projects', projectRoutes)
  app.use('/tasks', taskRoutes)
  
  return app
} 
