import { Router, type Request, type Response } from 'express'
import db from '../database.js'

const router = Router()

router.get('/', (req: Request, res: Response): void => {
  try {
    const { date, customer_id, status } = req.query
    let sql = `SELECT f.*, c.name as customer_name, c.phone as customer_phone
               FROM customer_followups f
               JOIN customers c ON f.customer_id = c.id`
    const params: unknown[] = []
    const conditions: string[] = []

    if (date && typeof date === 'string') {
      conditions.push('f.followup_date = ?')
      params.push(date)
    }

    if (customer_id && typeof customer_id === 'string') {
      conditions.push('f.customer_id = ?')
      params.push(customer_id)
    }

    if (status && typeof status === 'string') {
      conditions.push('f.status = ?')
      params.push(status)
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ')
    }

    sql += ' ORDER BY f.followup_date DESC, f.created_at DESC'
    const followups = db.prepare(sql).all(...params)
    res.json({ success: true, data: followups })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/today', (req: Request, res: Response): void => {
  try {
    const today = new Date().toISOString().split('T')[0]
    const followups = db.prepare(`
      SELECT f.*, c.name as customer_name, c.phone as customer_phone
      FROM customer_followups f
      JOIN customers c ON f.customer_id = c.id
      WHERE f.followup_date = ? AND f.status != 'completed'
      ORDER BY f.followup_date DESC, f.created_at DESC
    `).all(today)
    res.json({ success: true, data: followups })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/:id', (req: Request, res: Response): void => {
  try {
    const { id } = req.params
    const followup = db.prepare(`
      SELECT f.*, c.name as customer_name, c.phone as customer_phone
      FROM customer_followups f
      JOIN customers c ON f.customer_id = c.id
      WHERE f.id = ?
    `).get(id)

    if (!followup) {
      res.status(404).json({ success: false, error: 'Followup not found' })
      return
    }

    res.json({ success: true, data: followup })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.post('/', (req: Request, res: Response): void => {
  try {
    const { customer_id, followup_date, content, status } = req.body

    if (!customer_id || !followup_date) {
      res.status(400).json({ success: false, error: 'customer_id and followup_date are required' })
      return
    }

    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(customer_id)
    if (!customer) {
      res.status(404).json({ success: false, error: 'Customer not found' })
      return
    }

    const result = db.prepare(
      'INSERT INTO customer_followups (customer_id, followup_date, content, status) VALUES (?, ?, ?, ?)'
    ).run(customer_id, followup_date, content || '', status || 'pending')

    const followup = db.prepare('SELECT * FROM customer_followups WHERE id = ?').get(result.lastInsertRowid)
    res.status(201).json({ success: true, data: followup })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.put('/:id', (req: Request, res: Response): void => {
  try {
    const { id } = req.params
    const { followup_date, content, status } = req.body

    const existing = db.prepare('SELECT * FROM customer_followups WHERE id = ?').get(id) as {
      followup_date: string
      content: string
      status: string
    } | undefined

    if (!existing) {
      res.status(404).json({ success: false, error: 'Followup not found' })
      return
    }

    const newFollowupDate = followup_date ?? existing.followup_date
    const newContent = content ?? existing.content
    const newStatus = status ?? existing.status

    db.prepare(
      `UPDATE customer_followups SET followup_date = ?, content = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`
    ).run(newFollowupDate, newContent, newStatus, id)

    const followup = db.prepare('SELECT * FROM customer_followups WHERE id = ?').get(id)
    res.json({ success: true, data: followup })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.delete('/:id', (req: Request, res: Response): void => {
  try {
    const { id } = req.params

    const existing = db.prepare('SELECT * FROM customer_followups WHERE id = ?').get(id)
    if (!existing) {
      res.status(404).json({ success: false, error: 'Followup not found' })
      return
    }

    db.prepare('DELETE FROM customer_followups WHERE id = ?').run(id)
    res.json({ success: true, data: null })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

export default router
