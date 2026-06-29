// src/server.ts
import { createApp } from './app'

const app = createApp()
const port = process.env.PORT || 3000

app.listen(port, () => {
  console.log(`🚀 Servidor rodando em http://localhost:${port}`)
}) 
