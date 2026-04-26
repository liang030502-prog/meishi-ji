import { useEffect, useState } from 'react'
import { supabase, DEMO_USER_ID } from '../lib/supabase'
import type { TasteProfile } from '../lib/types'

const CUISINES = ['川菜', '湘菜', '粤菜', '闽菜', '浙菜', '苏菜', '鲁菜', '徽菜', '日料', '韩餐', '西餐', '东南亚', '火锅', '烧烤', '面馆', '快餐']
const TASTE_TAGS = ['辣', '清淡', '甜', '酸', '苦', '重口味', '养生', '油炸', '素食', '海鲜']

export function ProfilePage() {
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [profile, setProfile] = useState<Partial<TasteProfile>>({
    cuisine_preferences: [],
    taste_tags: [],
    budget_per_meal: 80,
  })

  useEffect(() => {
    supabase
      .from('taste_profile')
      .select('*')
      .eq('user_id', DEMO_USER_ID)
      .single()
      .then(({ data }) => {
        if (data) setProfile(data)
      })
  }, [])

  const toggle = (arr: string[], item: string, key: 'cuisine_preferences' | 'taste_tags') => {
    const next = arr.includes(item) ? arr.filter(x => x !== item) : [...arr, item]
    setProfile(p => ({ ...p, [key]: next }))
    setSaved(false)
  }

  const handleSave = async () => {
    setLoading(true)
    const { error } = await supabase.from('taste_profile').upsert({
      user_id: DEMO_USER_ID,
      cuisine_preferences: profile.cuisine_preferences || [],
      taste_tags: profile.taste_tags || [],
      budget_per_meal: profile.budget_per_meal || 80,
    })
    setLoading(false)
    if (!error) {
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    }
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-xl font-bold text-stone-800">👤 口味档案</h1>
        <p className="text-sm text-stone-400 mt-1">设置你的饮食偏好</p>
      </div>

      <div className="bg-white rounded-2xl p-5 shadow-sm border border-stone-100 space-y-5">
        {/* 预算 */}
        <div>
          <label className="text-xs font-medium text-stone-500 mb-1.5 block">
            人均预算：<span className="text-primary-500 font-bold">¥{profile.budget_per_meal}</span> / 餐
          </label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min="20"
              max="300"
              step="10"
              value={profile.budget_per_meal || 80}
              onChange={e => {
                setProfile(p => ({ ...p, budget_per_meal: parseInt(e.target.value) }))
                setSaved(false)
              }}
              className="flex-1 accent-primary-500"
            />
            <div className="flex items-center gap-1 bg-stone-100 rounded-lg px-3 py-2">
              <span className="text-sm text-stone-500">¥</span>
              <input
                type="number"
                min="1"
                max="9999"
                value={profile.budget_per_meal || 80}
                onChange={e => {
                  const val = parseInt(e.target.value)
                  if (!isNaN(val) && val > 0) {
                    setProfile(p => ({ ...p, budget_per_meal: val }))
                    setSaved(false)
                  }
                }}
                className="w-16 bg-transparent text-right font-bold text-stone-800 focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-between text-xs text-stone-400 mt-1">
            <span>¥20</span>
            <span>¥300</span>
          </div>
        </div>

        {/* 菜系偏好 */}
        <div>
          <label className="text-xs font-medium text-stone-500 mb-2 block">喜欢的菜系（可多选）</label>
          <div className="flex flex-wrap gap-2">
            {CUISINES.map(c => (
              <button
                key={c}
                type="button"
                onClick={() => toggle(profile.cuisine_preferences || [], c, 'cuisine_preferences')}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  (profile.cuisine_preferences || []).includes(c)
                    ? 'bg-primary-500 text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* 口味标签 */}
        <div>
          <label className="text-xs font-medium text-stone-500 mb-2 block">口味偏好（可多选）</label>
          <div className="flex flex-wrap gap-2">
            {TASTE_TAGS.map(t => (
              <button
                key={t}
                type="button"
                onClick={() => toggle(profile.taste_tags || [], t, 'taste_tags')}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  (profile.taste_tags || []).includes(t)
                    ? 'bg-amber-500 text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* 保存按钮 */}
        <button
          onClick={handleSave}
          disabled={loading}
          className="w-full bg-primary-500 hover:bg-primary-600 disabled:bg-primary-300 text-white font-medium py-3.5 rounded-xl transition-colors"
        >
          {loading ? '保存中...' : saved ? '✅ 已保存' : '💾 保存档案'}
        </button>
      </div>

      <p className="text-xs text-center text-stone-400">
        这些设置将用于推荐算法 · 数据仅保存在你的账号下
      </p>
    </div>
  )
}
