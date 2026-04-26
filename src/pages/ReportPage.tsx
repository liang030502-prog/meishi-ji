import { useEffect, useState } from 'react'
import { supabase, DEMO_USER_ID } from '../lib/supabase'
import type { FoodRecord, ExpenseRecord } from '../lib/types'

export function ReportPage() {
  const [foods, setFoods] = useState<FoodRecord[]>([])
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    const since = weekAgo.toISOString().split('T')[0]

    Promise.all([
      supabase.from('food_records').select('*').eq('user_id', DEMO_USER_ID).gte('date', since).order('date'),
      supabase.from('expense_records').select('*').eq('user_id', DEMO_USER_ID).gte('date', since).order('date'),
    ]).then(([f, e]) => {
      setFoods(f.data || [])
      setExpenses(e.data || [])
      setLoading(false)
    })
  }, [])

  if (loading) return <div className="text-center py-20 text-stone-400">加载中...</div>

  const totalFood = foods.reduce((s, f) => s + (f.amount || 0), 0)
  const totalExpense = expenses.reduce((s, e) => s + e.amount, 0)
  const totalCal = foods.reduce((s, f) => s + (f.calories || 0), 0)

  // 按分类统计支出
  const expenseByCategory = expenses.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + e.amount
    return acc
  }, {} as Record<string, number>)

  // 按日统计
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - i))
    return d.toISOString().split('T')[0]
  })

  const foodByDay = days.map(day => ({
    day,
    label: new Date(day).toLocaleDateString('zh-CN', { weekday: 'short' }),
    amount: foods.filter(f => f.date === day).reduce((s, f) => s + (f.amount || 0), 0),
    calories: foods.filter(f => f.date === day).reduce((s, f) => s + (f.calories || 0), 0),
  }))

  const maxFood = Math.max(...foodByDay.map(d => d.amount), 1)

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-xl font-bold text-stone-800">📊 周报</h1>
        <p className="text-sm text-stone-400 mt-1">过去7天汇总</p>
      </div>

      {/* 总体概览 */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-stone-100">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-xs text-stone-400">饮食支出</p>
            <p className="text-xl font-bold text-primary-500">¥{totalFood.toFixed(1)}</p>
          </div>
          <div>
            <p className="text-xs text-stone-400">总支出</p>
            <p className="text-xl font-bold text-emerald-500">¥{totalExpense.toFixed(1)}</p>
          </div>
          <div>
            <p className="text-xs text-stone-400">总热量</p>
            <p className="text-xl font-bold text-amber-500">{totalCal.toLocaleString()}</p>
            <p className="text-xs text-stone-400">kcal</p>
          </div>
        </div>
      </div>

      {/* 每日饮食趋势 */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-stone-100">
        <h3 className="text-sm font-medium text-stone-500 mb-4">📈 每日饮食支出趋势</h3>
        <div className="flex items-end gap-2 h-32">
          {foodByDay.map(d => (
            <div key={d.day} className="flex-1 flex flex-col items-center gap-1">
              <div className="w-full bg-primary-100 rounded-t-md relative" style={{ height: `${(d.amount / maxFood) * 100}px`, minHeight: d.amount > 0 ? '4px' : '0' }}>
                <div className="absolute -top-5 left-1/2 -translate-x-1/2 text-xs text-stone-500 whitespace-nowrap">
                  {d.amount > 0 ? `¥${d.amount.toFixed(0)}` : ''}
                </div>
              </div>
              <span className="text-xs text-stone-400">{d.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 支出分类 */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-stone-100">
        <h3 className="text-sm font-medium text-stone-500 mb-4">💸 支出分类</h3>
        {Object.keys(expenseByCategory).length === 0 ? (
          <p className="text-sm text-stone-400 text-center py-4">暂无账单数据</p>
        ) : (
          <div className="space-y-3">
            {Object.entries(expenseByCategory)
              .sort((a, b) => b[1] - a[1])
              .map(([cat, amount]) => (
                <div key={cat} className="flex items-center gap-3">
                  <span className="text-sm text-stone-600 w-12">{cat}</span>
                  <div className="flex-1 bg-stone-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full"
                      style={{ width: `${(amount / totalExpense) * 100}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium text-stone-700 w-16 text-right">¥{amount.toFixed(1)}</span>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* 饮食记录列表 */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-stone-100">
        <h3 className="text-sm font-medium text-stone-500 mb-3">🍽️ 饮食明细（{foods.length} 条）</h3>
        {foods.length === 0 ? (
          <p className="text-sm text-stone-400 text-center py-4">暂无饮食记录</p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {foods.map(f => (
              <div key={f.id} className="flex justify-between items-center text-sm">
                <div>
                  <span className="text-stone-700">{f.dish_name}</span>
                  <span className="text-stone-400 mx-2">·</span>
                  <span className="text-stone-400 text-xs">{f.date}</span>
                </div>
                <span className="text-primary-500 font-medium">¥{f.amount?.toFixed(1) || '-'}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
