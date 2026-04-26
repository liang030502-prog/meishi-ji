import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase, DEMO_USER_ID } from '../lib/supabase'

export function AddFoodPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    date: new Date().toISOString().split('T')[0],
    restaurant_name: '',
    dish_name: '',
    amount: '',
    calories: '',
    notes: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.restaurant_name.trim() || !form.dish_name.trim()) {
      alert('请填写餐厅名和菜品')
      return
    }

    setLoading(true)
    const { error } = await supabase.from('food_records').insert({
      user_id: DEMO_USER_ID,
      date: form.date,
      restaurant_name: form.restaurant_name.trim(),
      dish_name: form.dish_name.trim(),
      amount: form.amount ? parseFloat(form.amount) : null,
      calories: form.calories ? parseInt(form.calories) : null,
      notes: form.notes.trim() || null,
    })

    if (error) {
      alert('保存失败：' + error.message)
      setLoading(false)
    } else {
      navigate('/diary')
    }
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-xl font-bold text-stone-800">🍽️ 记饮食</h1>
        <p className="text-sm text-stone-400 mt-1">记录今天吃了什么</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-5 shadow-sm border border-stone-100 space-y-4">
        {/* 日期 */}
        <div>
          <label className="text-xs font-medium text-stone-500 mb-1.5 block">日期</label>
          <input
            type="date"
            value={form.date}
            onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
            className="w-full rounded-xl border border-stone-200 px-4 py-3 text-stone-800 focus:outline-none focus:ring-2 focus:ring-primary-300"
          />
        </div>

        {/* 餐厅名 */}
        <div>
          <label className="text-xs font-medium text-stone-500 mb-1.5 block">餐厅 / 外卖</label>
          <input
            type="text"
            placeholder="例如：麦当劳、沙坪坝火锅"
            value={form.restaurant_name}
            onChange={e => setForm(f => ({ ...f, restaurant_name: e.target.value }))}
            className="w-full rounded-xl border border-stone-200 px-4 py-3 text-stone-800 placeholder:text-stone-300 focus:outline-none focus:ring-2 focus:ring-primary-300"
          />
        </div>

        {/* 菜品名 */}
        <div>
          <label className="text-xs font-medium text-stone-500 mb-1.5 block">菜品</label>
          <input
            type="text"
            placeholder="例如：巨无霸套餐、酸菜鱼"
            value={form.dish_name}
            onChange={e => setForm(f => ({ ...f, dish_name: e.target.value }))}
            className="w-full rounded-xl border border-stone-200 px-4 py-3 text-stone-800 placeholder:text-stone-300 focus:outline-none focus:ring-2 focus:ring-primary-300"
          />
        </div>

        {/* 金额和热量 */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium text-stone-500 mb-1.5 block">金额（元）</label>
            <input
              type="number"
              step="0.1"
              placeholder="0"
              value={form.amount}
              onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
              className="w-full rounded-xl border border-stone-200 px-4 py-3 text-stone-800 placeholder:text-stone-300 focus:outline-none focus:ring-2 focus:ring-primary-300"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-stone-500 mb-1.5 block">热量（kcal）</label>
            <input
              type="number"
              placeholder="可选"
              value={form.calories}
              onChange={e => setForm(f => ({ ...f, calories: e.target.value }))}
              className="w-full rounded-xl border border-stone-200 px-4 py-3 text-stone-800 placeholder:text-stone-300 focus:outline-none focus:ring-2 focus:ring-primary-300"
            />
          </div>
        </div>

        {/* 备注 */}
        <div>
          <label className="text-xs font-medium text-stone-500 mb-1.5 block">备注（可选）</label>
          <textarea
            placeholder="口味、感受..."
            value={form.notes}
            onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
            rows={2}
            className="w-full rounded-xl border border-stone-200 px-4 py-3 text-stone-800 placeholder:text-stone-300 focus:outline-none focus:ring-2 focus:ring-primary-300 resize-none"
          />
        </div>

        {/* 提交按钮 */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-primary-500 hover:bg-primary-600 disabled:bg-primary-300 text-white font-medium py-3.5 rounded-xl transition-colors"
        >
          {loading ? '保存中...' : '💾 保存记录'}
        </button>
      </form>
    </div>
  )
}
