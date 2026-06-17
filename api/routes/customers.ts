import { Router, type Request, type Response } from 'express'
import db from '../database.js'

const router = Router()

router.get('/', (req: Request, res: Response): void => {
  try {
    const { search } = req.query
    let sql = `SELECT c.*,
      (SELECT COUNT(*) FROM id_photo_orders WHERE customer_id = c.id) +
      (SELECT COUNT(*) FROM printing_orders WHERE customer_id = c.id) as order_count,
      COALESCE(
        (SELECT MAX(created_at) FROM id_photo_orders WHERE customer_id = c.id),
        (SELECT MAX(created_at) FROM printing_orders WHERE customer_id = c.id)
      ) as last_order_date
      FROM customers c`
    const params: unknown[] = []

    if (search && typeof search === 'string') {
      sql += ' WHERE c.name LIKE ? OR c.phone LIKE ?'
      params.push(`%${search}%`, `%${search}%`)
    }

    sql += ' ORDER BY c.created_at DESC'
    const customers = db.prepare(sql).all(...params)
    res.json({ success: true, data: customers })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/:id', (req: Request, res: Response): void => {
  try {
    const { id } = req.params
    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(id)
    if (!customer) {
      res.status(404).json({ success: false, error: 'Customer not found' })
      return
    }

    const idPhotoOrders = db.prepare(
      'SELECT * FROM id_photo_orders WHERE customer_id = ? ORDER BY created_at DESC'
    ).all(id)

    const printingOrders = db.prepare(
      'SELECT * FROM printing_orders WHERE customer_id = ? ORDER BY created_at DESC'
    ).all(id)

    const lastIdPhotoDate = db.prepare(
      'SELECT MAX(created_at) as date FROM id_photo_orders WHERE customer_id = ?'
    ).get(id) as { date: string | null }

    const lastPrintingDate = db.prepare(
      'SELECT MAX(created_at) as date FROM printing_orders WHERE customer_id = ?'
    ).get(id) as { date: string | null }

    const pendingFollowups = db.prepare(
      "SELECT COUNT(*) as count FROM customer_followups WHERE customer_id = ? AND status = 'pending'"
    ).get(id) as { count: number }

    const followups = db.prepare(
      'SELECT * FROM customer_followups WHERE customer_id = ? ORDER BY followup_date DESC, created_at DESC'
    ).all(id)

    res.json({
      success: true,
      data: {
        ...(customer as Record<string, unknown>),
        id_photo_orders: idPhotoOrders,
        printing_orders: printingOrders,
        last_id_photo_date: lastIdPhotoDate.date,
        last_printing_date: lastPrintingDate.date,
        pending_followups: pendingFollowups.count,
        followups,
      },
    })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.post('/', (req: Request, res: Response): void => {
  try {
    const { name, phone } = req.body
    if (!name) {
      res.status(400).json({ success: false, error: 'Name is required' })
      return
    }

    const result = db.prepare(
      'INSERT INTO customers (name, phone) VALUES (?, ?)'
    ).run(name, phone || '')

    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(result.lastInsertRowid)
    res.status(201).json({ success: true, data: customer })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.put('/:id', (req: Request, res: Response): void => {
  try {
    const { id } = req.params
    const { name, phone } = req.body

    const existing = db.prepare('SELECT * FROM customers WHERE id = ?').get(id)
    if (!existing) {
      res.status(404).json({ success: false, error: 'Customer not found' })
      return
    }

    db.prepare(
      'UPDATE customers SET name = ?, phone = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(name ?? (existing as { name: string }).name, phone ?? (existing as { phone: string }).phone, id)

    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(id)
    res.json({ success: true, data: customer })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

export default router
