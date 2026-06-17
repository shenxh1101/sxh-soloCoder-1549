import { Router, type Request, type Response } from 'express'
import db from '../database.js'

const router = Router()

router.get('/monthly', (req: Request, res: Response): void => {
  try {
    const { month } = req.query

    if (!month || typeof month !== 'string') {
      res.status(400).json({ success: false, error: 'month query parameter is required (YYYY-MM)' })
      return
    }

    const idPhotoStats = db.prepare(
      `SELECT COUNT(*) as id_photo_count, COALESCE(SUM(price), 0) as id_photo_revenue
       FROM id_photo_orders
       WHERE strftime('%Y-%m', created_at) = ?`
    ).get(month) as { id_photo_count: number; id_photo_revenue: number }

    const printingStats = db.prepare(
      `SELECT COUNT(*) as printing_count, COALESCE(SUM(quantity), 0) as printing_sheets, COALESCE(SUM(price), 0) as printing_revenue
       FROM printing_orders
       WHERE strftime('%Y-%m', created_at) = ?`
    ).get(month) as { printing_count: number; printing_sheets: number; printing_revenue: number }

    res.json({
      success: true,
      data: {
        id_photo_count: idPhotoStats.id_photo_count,
        id_photo_revenue: idPhotoStats.id_photo_revenue,
        printing_count: printingStats.printing_count,
        printing_sheets: printingStats.printing_sheets,
        printing_revenue: printingStats.printing_revenue,
        total_revenue: idPhotoStats.id_photo_revenue + printingStats.printing_revenue,
      },
    })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/trend', (req: Request, res: Response): void => {
  try {
    const months = db.prepare(`
      WITH RECURSIVE months(month) AS (
        SELECT strftime('%Y-%m', 'now', '-5 months')
        UNION ALL
        SELECT strftime('%Y-%m', month || '-01', '+1 month')
        FROM months
        WHERE month < strftime('%Y-%m', 'now')
      )
      SELECT month FROM months ORDER BY month
    `).all() as { month: string }[]

    const trend = months.map(({ month }) => {
      const idPhotoStats = db.prepare(
        `SELECT COALESCE(SUM(price), 0) as revenue FROM id_photo_orders WHERE strftime('%Y-%m', created_at) = ?`
      ).get(month) as { revenue: number }

      const printingStats = db.prepare(
        `SELECT COALESCE(SUM(quantity), 0) as sheets, COALESCE(SUM(price), 0) as revenue FROM printing_orders WHERE strftime('%Y-%m', created_at) = ?`
      ).get(month) as { sheets: number; revenue: number }

      return {
        month,
        id_photo_revenue: idPhotoStats.revenue,
        printing_sheets: printingStats.sheets,
        printing_revenue: printingStats.revenue,
        total_revenue: idPhotoStats.revenue + printingStats.revenue,
      }
    })

    res.json({ success: true, data: trend })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/ranking', (req: Request, res: Response): void => {
  try {
    const { month } = req.query

    if (!month || typeof month !== 'string') {
      res.status(400).json({ success: false, error: 'month query parameter is required (YYYY-MM)' })
      return
    }

    const ranking = db.prepare(
      `SELECT size, SUM(quantity) as count
       FROM printing_orders
       WHERE strftime('%Y-%m', created_at) = ?
       GROUP BY size
       ORDER BY count DESC`
    ).all(month)

    res.json({ success: true, data: ranking })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

export default router
