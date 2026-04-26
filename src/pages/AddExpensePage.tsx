import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase, DEMO_USER_ID } from '../lib/supabase'

const CATEGORIES = ['外卖', '堂食', '购物', '交通', '其他'] as const
const PAYMENTS = ['微信', '支付宝', '现金'] as const

export function AddExpensePage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    date: new Date().toISOString().split('T')[0],
    amount: '',
    category: '外卖' as typeof CATEGORIES[number],
    payment_method: '微信' as typeof PAYMENTS[number],
    notes: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.amount || parseFloat(form.amount) <= 0) {
      alert('请填写金额')
      return
    }

    setLoading(true)
    const { error } = await supabase.from('expense_records').insert({
      user_id: DEMO_USER_ID,
      date: form.date,
      amount: parseFloat(form.amount),
      category: form.category,
      payment_method: form.payment_method,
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
        <h1 className="text-xl font-bold text-stone-800">💰 记账单</h1>
        <p className="text-sm text-stone-400 mt-1">记录花了多少钱</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-5 shadow-sm border border-stone-100 space-y-4">
        {/* 日期 */}
        <div>
          <label className="text-xs font-medium text-stone-500 mb-1.5 block">日期</label>
          <input
            type="date"
            value={form.date}
            onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
            className="w-full rounded-xl border border-stone-200 px-4 py-3 text-stone-800 focus:outline-none focus:ring-2 focus:ring-emerald-300"
          />
        </div>

        {/* 金额 */}
        <div>
          <label className="text-xs font-medium text-stone-500 mb-1.5 block">金额（元）</label>
          <input
            type="number"
            step="0.01"
            placeholder="0.00"
            value={form.amount}
            onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
            className="w-full rounded-xl border border-stone-200 px-4 py-3 text-2xl font-bold text-emerald-600 placeholder:text-stone-300 focus:outline-none focus:ring-2 focus:ring-emerald-300"
          />
        </div>

        {/* 分类 */}
        <div>
          <label className="text-xs font-medium text-stone-500 mb-1.5 block">分类</label>
          <div className="grid grid-cols-5 gap-2">
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setForm(f => ({ ...f, category: cat }))}
                className={`py-2 rounded-lg text-sm font-medium transition-colors ${
                  form.category === cat
                    ? 'bg-emerald-500 text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* 支付方式 */}
        <div>
          <label className="text-xs font-medium text-stone-500 mb-1.5 block">支付方式</label>
          <div className="grid grid-cols-3 gap-2">
            {PAYMENTS.map(pay => (
              <button
                key={pay}
                type="button"
                onClick={() => setForm(f => ({ ...f, payment_method: pay }))}
                className={`py-2 rounded-lg text-sm font-medium transition-colors ${
                  form.payment_method === pay
                    ? 'bg-stone-700 text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {pay}
              </button>
            ))}
          </div>
        </div>

        {/* 备注 */}
        <div>
          <label className="text-xs font-medium text-stone-500 mb-1.5 block">备注（可选）</label>
          <textarea
            placeholder="买什么东西..."
            value={form.notes}
            onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
            rows={2}
            className="w-full rounded-xl border border-stone-200 px-4 py-3 text-stone-800 placeholder:text-stone-300 focus:outline-none focus:ring-2 focus:ring-emerald-300 resize-none"
          />
        </div>

        {/* 提交按钮 */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-300 text-white font-medium py-3.5 rounded-xl transition-colors"
        >
          {loading ? '保存中...' : '💾 保存账单'}
        </button>
      </form>
    </div>
  )
}
