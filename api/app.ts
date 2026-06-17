/**
 * This is a API server
 */

import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import path from 'path'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import customerRoutes from './routes/customers.js'
import idPhotoRoutes from './routes/id-photos.js'
import printingRoutes from './routes/printings.js'
import inventoryRoutes from './routes/inventory.js'
import statisticsRoutes from './routes/statistics.js'
import followupRoutes from './routes/followups.js'

// for esm mode
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// load env
dotenv.config()

// initialize database
import './database.js'

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

/**
 * API Routes
 */
app.use('/api/customers', customerRoutes)
app.use('/api/id-photos', idPhotoRoutes)
app.use('/api/printings', printingRoutes)
app.use('/api/inventory', inventoryRoutes)
app.use('/api/statistics', statisticsRoutes)
app.use('/api/followups', followupRoutes)

/**
 * health
 */
app.use(
  '/api/health',
  (req: Request, res: Response, next: NextFunction): void => {
    res.status(200).json({
      success: true,
      message: 'ok',
    })
  },
)

/**
 * error handler middleware
 */
app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  res.status(500).json({
    success: false,
    error: 'Server internal error',
  })
})

/**
 * 404 handler
 */
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  })
})

export default app
