import { Router, type Request, type Response } from 'express'
import db from '../database.js'

const router = Router()

router.get('/', (req: Request, res: Response): void => {
  try {
    const items = db.prepare('SELECT * FROM inventory ORDER BY size').all()
    res.json({ success: true, data: items })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.post('/restock', (req: Request, res: Response): void => {
  try {
    const { size, quantity, note } = req.body

    if (!size || !quantity || quantity <= 0) {
      res.status(400).json({ success: false, error: 'size and positive quantity are required' })
      return
    }

    const existing = db.prepare('SELECT * FROM inventory WHERE size = ?').get(size)
    if (!existing) {
      res.status(404).json({ success: false, error: 'Inventory item not found' })
      return
    }

    const restock = db.transaction(() => {
      db.prepare(
        'UPDATE inventory SET quantity = quantity + ?, updated_at = CURRENT_TIMESTAMP WHERE size = ?'
      ).run(quantity, size)

      const item = db.prepare('SELECT * FROM inventory WHERE size = ?').get(size)

      db.prepare(
        `INSERT INTO inventory_logs (size, change_type, quantity, balance_after, note)
         VALUES (?, 'restock', ?, ?, ?)`
      ).run(size, quantity, (item as { quantity: number }).quantity, note || '')

      return item
    })

    const item = restock()
    res.json({ success: true, data: item })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/logs', (req: Request, res: Response): void => {
  try {
    const { size } = req.query
    let sql = 'SELECT * FROM inventory_logs'
    const params: unknown[] = []

    if (size && typeof size === 'string') {
      sql += ' WHERE size = ?'
      params.push(size)
    }

    sql += ' ORDER BY created_at DESC'
    const logs = db.prepare(sql).all(...params)
    res.json({ success: true, data: logs })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/alerts', (req: Request, res: Response): void => {
  try {
    const items = db.prepare(
      'SELECT * FROM inventory WHERE quantity <= alert_threshold ORDER BY size'
    ).all()
    res.json({ success: true, data: items })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

export default router
