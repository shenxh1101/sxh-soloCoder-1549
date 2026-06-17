import { Router, type Request, type Response } from 'express'
import db from '../database.js'

const router = Router()

const PRICING: Record<string, number> = {
  '5inch': 2,
  '6inch': 3,
  '7inch': 5,
}

router.get('/', (req: Request, res: Response): void => {
  try {
    const { status, date } = req.query
    let sql = `SELECT o.*, c.name as customer_name, c.phone as customer_phone FROM printing_orders o JOIN customers c ON o.customer_id = c.id`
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
       FROM printing_orders o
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
    const { customer_id, size, quantity } = req.body

    if (!customer_id || !size || !quantity) {
      res.status(400).json({ success: false, error: 'customer_id, size, and quantity are required' })
      return
    }

    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(customer_id)
    if (!customer) {
      res.status(404).json({ success: false, error: 'Customer not found' })
      return
    }

    const unitPrice = PRICING[size]
    if (unitPrice === undefined) {
      res.status(400).json({ success: false, error: 'Invalid size' })
      return
    }

    const price = unitPrice * quantity

    let needed = 0
    let available = 0

    const createOrder = db.transaction(() => {
      const inventory = db.prepare(
        'SELECT * FROM inventory WHERE size = ?'
      ).get(size) as { quantity: number } | undefined

      if (!inventory) {
        throw new Error('Inventory not found for size: ' + size)
      }

      if (inventory.quantity < quantity) {
        needed = quantity
        available = inventory.quantity
        throw new Error('Insufficient inventory')
      }

      db.prepare(
        'UPDATE inventory SET quantity = quantity - ?, updated_at = CURRENT_TIMESTAMP WHERE size = ?'
      ).run(quantity, size)

      const result = db.prepare(
        'INSERT INTO printing_orders (customer_id, size, quantity, price) VALUES (?, ?, ?, ?)'
      ).run(customer_id, size, quantity, price)

      const orderId = result.lastInsertRowid as number

      const updatedInventory = db.prepare(
        'SELECT * FROM inventory WHERE size = ?'
      ).get(size)

      db.prepare(
        `INSERT INTO inventory_logs (size, change_type, quantity, balance_after, related_order_id)
         VALUES (?, 'print', ?, ?, ?)`
      ).run(size, quantity, (updatedInventory as { quantity: number }).quantity, orderId)

      const order = db.prepare('SELECT * FROM printing_orders WHERE id = ?').get(orderId)
      return { order, inventory: updatedInventory }
    })

    const result = createOrder()
    res.status(201).json({ success: true, data: result })
  } catch (error) {
    const msg = (error as Error).message
    if (msg === 'Insufficient inventory') {
      res.status(400).json({
        success: false,
        error: msg,
        data: { needed, available, deficit: needed - available }
      })
      return
    }
    res.status(500).json({ success: false, error: msg })
  }
})

router.put('/:id', (req: Request, res: Response): void => {
  try {
    const { id } = req.params
    const { status } = req.body

    const existing = db.prepare('SELECT * FROM printing_orders WHERE id = ?').get(id)
    if (!existing) {
      res.status(404).json({ success: false, error: 'Order not found' })
      return
    }

    db.prepare(
      'UPDATE printing_orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(status ?? (existing as { status: string }).status, id)

    const order = db.prepare('SELECT * FROM printing_orders WHERE id = ?').get(id)
    res.json({ success: true, data: order })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

export default router
