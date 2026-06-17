import { Router, type Request, type Response } from 'express'
import db from '../database.js'

const router = Router()

const PRICING: Record<string, number> = {
  one_inch: 25,
  two_inch: 30,
  passport: 50,
}

router.get('/', (req: Request, res: Response): void => {
  try {
    const { status, date, photo_status, has_photo } = req.query
    let sql = `SELECT o.*, c.name as customer_name, c.phone as customer_phone FROM id_photo_orders o JOIN customers c ON o.customer_id = c.id`
    const params: unknown[] = []
    const conditions: string[] = []

    if (status && typeof status === 'string') {
      conditions.push('o.status = ?')
      params.push(status)
    }

    if (date && typeof date === 'string') {
      conditions.push("date(o.created_at) = date(?)")
      params.push(date)
    }

    if (photo_status && typeof photo_status === 'string') {
      conditions.push('o.photo_status = ?')
      params.push(photo_status)
    }

    if (has_photo && typeof has_photo === 'string') {
      if (has_photo === 'true') {
        conditions.push("o.photo_url != ''")
      } else if (has_photo === 'false') {
        conditions.push("o.photo_url = ''")
      }
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ')
    }

    sql += ' ORDER BY o.created_at DESC'
    const orders = db.prepare(sql).all(...params)
    res.json({ success: true, data: orders })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/:id', (req: Request, res: Response): void => {
  try {
    const { id } = req.params
    const order = db.prepare(
      `SELECT o.*, c.name as customer_name, c.phone as customer_phone
       FROM id_photo_orders o
       JOIN customers c ON o.customer_id = c.id
       WHERE o.id = ?`
    ).get(id)

    if (!order) {
      res.status(404).json({ success: false, error: 'Order not found' })
      return
    }

    res.json({ success: true, data: order })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.post('/', (req: Request, res: Response): void => {
  try {
    const { customer_id, size, background, note, photo_url, photo_status } = req.body

    if (!customer_id || !size || !background) {
      res.status(400).json({ success: false, error: 'customer_id, size, and background are required' })
      return
    }

    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(customer_id)
    if (!customer) {
      res.status(404).json({ success: false, error: 'Customer not found' })
      return
    }

    const price = PRICING[size]
    if (price === undefined) {
      res.status(400).json({ success: false, error: 'Invalid size' })
      return
    }

    const result = db.prepare(
      'INSERT INTO id_photo_orders (customer_id, size, background, price, note, photo_url, photo_status) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(customer_id, size, background, price, note || '', photo_url || '', photo_status || '')

    const order = db.prepare('SELECT * FROM id_photo_orders WHERE id = ?').get(result.lastInsertRowid)
    res.status(201).json({ success: true, data: order })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.put('/:id', (req: Request, res: Response): void => {
  try {
    const { id } = req.params
    const { status, size, background, note, photo_url, photo_status } = req.body

    const existing = db.prepare('SELECT * FROM id_photo_orders WHERE id = ?').get(id) as {
      size: string
      background: string
      note: string
      status: string
      photo_url: string
      photo_status: string
    } | undefined

    if (!existing) {
      res.status(404).json({ success: false, error: 'Order not found' })
      return
    }

    const newSize = size ?? existing.size
    const newBackground = background ?? existing.background
    const newNote = note ?? existing.note
    const newStatus = status ?? existing.status
    const newPhotoUrl = photo_url ?? existing.photo_url
    const newPhotoStatus = photo_status ?? existing.photo_status
    const price = PRICING[newSize] ?? PRICING[existing.size]

    db.prepare(
      `UPDATE id_photo_orders SET size = ?, background = ?, note = ?, status = ?, photo_url = ?, photo_status = ?, price = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`
    ).run(newSize, newBackground, newNote, newStatus, newPhotoUrl, newPhotoStatus, price, id)

    const order = db.prepare('SELECT * FROM id_photo_orders WHERE id = ?').get(id)
    res.json({ success: true, data: order })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

export default router
