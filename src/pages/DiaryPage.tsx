import { useEffect, useState } from 'react'
import { supabase, DEMO_USER_ID } from '../lib/supabase'
import type { FoodRecord, ExpenseRecord } from '../lib/types'

export function DiaryPage() {
  const [foods, setFoods] = useState<FoodRecord[]>([])
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([])
  const [loading, setLoading] = useState(true)

  const today = new Date().toISOString().split('T')[0]

  useEffect(() => {
    Promise.all([
      supabase.from('food_records').select('*').eq('user_id', DEMO_USER_ID).eq('date', today).order('created_at'),
      supabase.from('expense_records').select('*').eq('user_id', DEMO_USER_ID).eq('date', today).order('created_at'),
    ]).then(([foodRes, expenseRes]) => {
      setFoods(foodRes.data || [])
      setExpenses(expenseRes.data || [])
      setLoading(false)
    })
  }, [])

  const totalFoodAmount = foods.reduce((sum, f) => sum + (f.amount || 0), 0)
  const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0)

  if (loading) {
    return <div className="text-center py-20 text-stone-400">加载中...</div>
  }

  return (
    <div className="space-y-6">
      {/* 日期标题 */}
      <div className="text-center">
        <p className="text-sm text-stone-400">今日</p>
        <h1 className="text-2xl font-bold text-stone-800">
          {new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' })}
        </h1>
      </div>

      {/* 汇总卡片 */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-stone-100">
          <p className="text-xs text-stone-400 mb-1">饮食支出</p>
          <p className="text-2xl font-bold text-primary-500">¥{totalFoodAmount.toFixed(1)}</p>
          <p className="text-xs text-stone-400 mt-1">{foods.length} 笔记录</p>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-stone-100">
          <p className="text-xs text-stone-400 mb-1">总支出</p>
          <p className="text-2xl font-bold text-emerald-500">¥{totalExpense.toFixed(1)}</p>
          <p className="text-xs text-stone-400 mt-1">{expenses.length} 笔账单</p>
        </div>
      </div>

      {/* 饮食记录 */}
      <section>
        <h2 className="text-sm font-medium text-stone-500 mb-3">🍽️ 吃了什么</h2>
        {foods.length === 0 ? (
          <div className="space-y-3">
            <EmptyState icon="🍽️" text="今天还没有饮食记录" sub="点击下方按钮开始记录" />
            <a
              href="/add-food"
              className="flex items-center justify-center gap-2 w-full bg-primary-500 hover:bg-primary-600 text-white font-medium py-3 rounded-xl transition-colors"
            >
              🍽️ 记饮食
            </a>
          </div>
        ) : (
          <div className="space-y-2">
            {foods.map(food => (
              <div key={food.id} className="bg-white rounded-xl p-4 shadow-sm border border-stone-100">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium text-stone-800">{food.dish_name}</p>
                    <p className="text-xs text-stone-400 mt-0.5">{food.restaurant_name}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-primary-500">¥{food.amount?.toFixed(1) || '-'}</p>
                    {food.calories && <p className="text-xs text-stone-400">{food.calories} kcal</p>}
                  </div>
                </div>
                {food.notes && <p className="text-xs text-stone-400 mt-2 italic">{food.notes}</p>}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 账单记录 */}
      <section>
        <h2 className="text-sm font-medium text-stone-500 mb-3">💰 账单</h2>
        {expenses.length === 0 ? (
          <div className="space-y-3">
            <EmptyState icon="💰" text="今天还没有账单" sub="点击下方按钮开始记录" />
            <a
              href="/add-expense"
              className="flex items-center justify-center gap-2 w-full bg-emerald-500 hover:bg-emerald-600 text-white font-medium py-3 rounded-xl transition-colors"
            >
              💰 记账单
            </a>
          </div>
        ) : (
          <div className="space-y-2">
            {expenses.map(exp => (
              <div key={exp.id} className="bg-white rounded-xl p-4 shadow-sm border border-stone-100">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium text-stone-800">{exp.category}</p>
                    <p className="text-xs text-stone-400 mt-0.5">{exp.payment_method}</p>
                  </div>
                  <p className="font-medium text-emerald-600">-¥{exp.amount.toFixed(1)}</p>
                </div>
                {exp.notes && <p className="text-xs text-stone-400 mt-2 italic">{exp.notes}</p>}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

function EmptyState({ icon, text, sub }: { icon: string; text: string; sub: string }) {
  return (
    <div className="bg-white rounded-2xl p-8 text-center border border-stone-100 shadow-sm">
      <p className="text-4xl mb-3">{icon}</p>
      <p className="font-medium text-stone-500">{text}</p>
      <p className="text-xs text-stone-400 mt-1">{sub}</p>
    </div>
  )
}
