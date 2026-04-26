import { useState, useEffect } from 'react'
import { supabase, DEMO_USER_ID } from '../lib/supabase'
import type { TasteProfile, FoodRecord } from '../lib/types'

// SiliconFlow API（Qwen2.5-7B-Instruct）— 走 Vite 代理规避 CORS
const SF_API_KEY = 'sk-zocbgifuefesdzlfnzeivucdbmzdwmdelippieegprpirlhn'
const SF_BASE_URL = '/api/sf'

// ─── JSON 强制解析引擎 ───────────────────────────────────────

/**
 * 多层提取策略：
 * 1. 直接 JSON.parse
 * 2. 剥除 markdown 代码块（```json ...``` / ```...```）
 * 3. 定位最外层 { ... } 并截取
 * 4. 修复常见格式问题（尾部逗号、单引号、注释）
 * 5. 全部失败 → 返回 null
 */
function extractJSON(raw: string): any | null {
  const trimmed = raw.trim()

  // Strategy 1: direct parse
  try { return JSON.parse(trimmed) } catch {}

  // Strategy 2: strip markdown code blocks
  const withoutFence = trimmed
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/, '')
    .replace(/\s*```$/, '')
    .trim()
  try { return JSON.parse(withoutFence) } catch {}

  // Strategy 3: extract outermost {...} or [...]
  const firstBrace = withoutFence.indexOf('{')
  const lastBrace = withoutFence.lastIndexOf('}')
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    const candidate = withoutFence.slice(firstBrace, lastBrace + 1)
    try { return JSON.parse(candidate) } catch {}
  }

  // Strategy 3b: extract outermost [...] for array responses
  const firstBracket = withoutFence.indexOf('[')
  const lastBracket = withoutFence.lastIndexOf(']')
  if (firstBracket !== -1 && lastBracket > firstBracket) {
    const candidate = withoutFence.slice(firstBracket, lastBracket + 1)
    try {
      const parsed = JSON.parse(candidate)
      // 如果是数组
      if (Array.isArray(parsed)) {
        // 情况A: [{recommendations:[...]}] — 数组里第一个元素有 recommendations 键
        if (parsed.length > 0 && parsed[0] && typeof parsed[0] === 'object' && 'recommendations' in parsed[0]) {
          return parsed[0]
        }
        // 情况B: [{name:"..."}] — 数组本身就是要的推荐列表
        if (parsed.length > 0 && parsed[0]?.name) {
          return { recommendations: parsed }
        }
        // 情况C: 空数组
        return null
      }
      return parsed
    } catch {}
  }

  // Strategy 4: aggressive cleanup
  const cleaned = withoutFence
    .replace(/(['"])\s*,\s*([}\]])/g, '$2')   // trailing commas
    .replace(/,(\s*[}\]])/g, '$1')
    .replace(/: '([^']*?)'/g, ': "$1"')          // single quotes
    .replace(/\/\/.*$/gm, '')                   // line comments
    .replace(/\/\*[\s\S]*?\*\//g, '')           // block comments
    .replace(/,\s*([}\]])/g, '$1')               // more trailing commas
  try { return JSON.parse(cleaned) } catch {}

  return null
}

// ─── Prompt 构建 ───────────────────────────────────────────

// ─── 口味分析引擎 ───────────────────────────────────────────

interface FoodAnalysis {
  /** 出现2次及以上的菜品（常吃） */
  favorites: { dish_name: string; restaurant_name: string; count: number }[]
  /** 3天内吃过的菜品（下调权重） */
  recentlyEaten: string[]
  /** 所有历史菜品集合（用于排除同质化） */
  allDishes: string[]
  /** 出现1次的菜品（尝鲜候选） */
  noveltyDishes: { dish_name: string; restaurant_name: string }[]
}

const RECENT_WINDOW_DAYS = 3
const FAVORITE_MIN_COUNT = 2

function analyzeFoodHistory(foods: FoodRecord[]): FoodAnalysis {
  // 统计每道菜的出现次数
  const dishCount: Record<string, number> = {}
  const dishRestaurant: Record<string, string> = {}

  for (const f of foods) {
    const key = f.dish_name
    dishCount[key] = (dishCount[key] || 0) + 1
    dishRestaurant[key] = f.restaurant_name
  }

  const today = new Date()
  const recentSet = new Set<string>()

  for (const f of foods) {
    const diff = Math.floor((today.getTime() - new Date(f.date).getTime()) / (1000 * 60 * 60 * 24))
    if (diff <= RECENT_WINDOW_DAYS) {
      recentSet.add(f.dish_name)
    }
  }

  const favorites: FoodAnalysis['favorites'] = []
  const noveltyDishes: FoodAnalysis['noveltyDishes'] = []
  const allDishes: string[] = []

  for (const [dish, count] of Object.entries(dishCount)) {
    allDishes.push(dish)
    if (count >= FAVORITE_MIN_COUNT) {
      favorites.push({ dish_name: dish, restaurant_name: dishRestaurant[dish], count })
    } else {
      noveltyDishes.push({ dish_name: dish, restaurant_name: dishRestaurant[dish] })
    }
  }

  // 按出现次数降序排列
  favorites.sort((a, b) => b.count - a.count)

  return {
    favorites,
    recentlyEaten: Array.from(recentSet),
    allDishes,
    noveltyDishes,
  }
}

const SYSTEM_PROMPT = `你是一个美食推荐助手。你的任务是：根据用户的历史饮食记录和个人偏好，推荐 2-3 个餐厅。

【推荐策略】
1. 优先推荐用户常吃的同类餐厅（高频喜好）
2. 同时必须包含 1-2 个尝鲜推荐（用户没吃过的菜系或餐厅，避免结果同质化）
3. 最近 3 天内吃过的食物，理由中要说明"换换口味"

【输出格式】必须是【有效的纯 JSON】，不带任何前缀、后缀或标记。严格遵循格式。
{
  "recommendations": [
    {
      "name": "餐厅名称",
      "cuisine": "菜系",
      "reason": "推荐理由（50字以内，结合用户历史偏好）",
      "suitable_for": "适合场景"
    }
  ]
}`

function buildUserPrompt(profile: TasteProfile | null, recentFoods: FoodRecord[], locationText: string, location: { lat: number; lng: number } | null): string {
  const analysis = analyzeFoodHistory(recentFoods)

  const prefs = profile
    ? `口味偏好：${profile.cuisine_preferences.join(', ') || '不限'}\n口味标签：${profile.taste_tags.join(', ') || '不限'}\n人均预算：¥${profile.budget_per_meal}/餐`
    : '暂无口味档案'

  // 常吃菜品（高频）
  const favoritesSection = analysis.favorites.length > 0
    ? `【高频喜好】以下菜品用户反复吃过，推荐同类餐厅：\n${analysis.favorites.map(f => `  · ${f.dish_name}（${f.restaurant_name}，${f.count}次）`).join('\n')}`
    : '【高频喜好】暂无（历史记录不足）'

  // 最近吃过（权重下调）
  const recentlySection = analysis.recentlyEaten.length > 0
    ? `【最近3天吃过】这些菜品降低重复推荐权重：\n  · ${analysis.recentlyEaten.join('、')}`
    : '【最近吃过】无近期记录'

  // 尝鲜候选
  const noveltySection = analysis.noveltyDishes.length > 0
    ? `【尝鲜候选】以下是用户偶尔吃过的菜品，推荐类似但不同的餐厅：\n${analysis.noveltyDishes.slice(0, 5).map(f => `  · ${f.dish_name}（${f.restaurant_name}）`).join('\n')}`
    : '【尝鲜候选】无（历史记录不足）'

  const loc = locationText
    ? `用户位置：${locationText}（经纬度：${location?.lat.toFixed(2)}, ${location?.lng.toFixed(2)}）`
    : '用户未提供位置，将根据口味偏好推荐'

  return `你是一个美食推荐助手。请根据以下信息推荐 2-3 个餐厅：

${prefs}

${favoritesSection}

${recentlySection}

${noveltySection}

${loc}

【推荐要求】
- 必须输出 2-3 个推荐，其中至少 1 个是"常吃同类"（与高频喜好相关），至少 1 个是"尝鲜推荐"（与历史记录不同的餐厅或菜系）
- 如果高频喜好和尝鲜候选都为空，则根据口味偏好推荐
- 理由要结合用户历史，不能泛泛而谈

【输出格式】纯 JSON，不要有 \`\`\` 或其他标记：
{
  "recommendations": [
    {
      "name": "餐厅名称",
      "cuisine": "菜系",
      "reason": "推荐理由（50字以内）",
      "suitable_for": "适合场景"
    }
  ]
}`
}

// ─── LLM 调用 ───────────────────────────────────────────────

const SYSTEM_PROMPT = `你是一个美食推荐助手。你的任务是根据用户的口味偏好和历史记录，推荐餐厅。输出必须是【有效的纯 JSON】，不带任何前缀、后缀或标记。严格遵循格式，不要有注释。`

async function callLLM(profile: TasteProfile | null, recentFoods: FoodRecord[], locationText: string, location: { lat: number; lng: number } | null): Promise<any[]> {
  const resp = await fetch(`${SF_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${SF_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'Qwen/Qwen2.5-7B-Instruct',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: buildUserPrompt(profile, recentFoods, locationText, location) },
      ],
      temperature: 0.1,
      max_tokens: 512,
    }),
  })

  if (!resp.ok) {
    throw new Error(`API 错误: ${resp.status}`)
  }

  const data = await resp.json()
  const raw = data.choices?.[0]?.message?.content || ''

  // 多层 JSON 提取
  const parsed = extractJSON(raw)
  if (parsed?.recommendations) {
    return parsed.recommendations
  }

  // 提取失败，返回空数组（触发降级方案）
  console.warn('[LLM] JSON 提取失败，降级到本地推荐引擎。原始内容:', raw.slice(0, 200))
  return []
}

// ─── 本地降级推荐引擎 ───────────────────────────────────────

function generateLocalRecommendation(profile: TasteProfile | null, recentFoods: FoodRecord[]): any[] {
  const analysis = analyzeFoodHistory(recentFoods)

  if (!profile && analysis.allDishes.length === 0) {
    return [
      {
        name: '设置口味档案',
        cuisine: '系统提示',
        reason: '去「我的」页面设置口味偏好，推荐会更精准',
        suitable_for: '开始使用',
      },
    ]
  }

  const cuisine = profile?.cuisine_preferences?.[0] || '川菜'
  const tag = profile?.taste_tags?.[0] || '辣'
  const budget = profile?.budget_per_meal || 80
  const recs: any[] = []

  // ── 高频喜好推荐（同类餐厅）
  if (analysis.favorites.length > 0) {
    const top = analysis.favorites[0]
    recs.push({
      name: `再来一顿：${top.restaurant_name}`,
      cuisine: cuisine,
      reason: `这是你反复光顾的店（${top.count}次），品质稳定，不会失望`,
      suitable_for: `回味经典 · 人均¥${budget}`,
    })
  }

  // ── 尝鲜推荐（与历史不同）
  if (analysis.noveltyDishes.length > 0) {
    // 推荐一个与用户常吃不同的菜系
    const allCuisines = ['川菜', '粤菜', '日料', '韩餐', '东南亚', '湘菜', '西餐']
    const currentCuisine = profile?.cuisine_preferences?.[0] || '川菜'
    const tryCuisine = allCuisines.find(c => c !== currentCuisine) || '日料'
    recs.push({
      name: `${tryCuisine}尝鲜店`,
      cuisine: tryCuisine,
      reason: '换个口味，发现新大陆，符合你爱探索的饮食风格',
      suitable_for: `尝鲜探索 · 人均¥${Math.round(budget * 1.1)}`,
    })
  }

  // ── 基于口味的常规推荐（兜底）
  recs.push({
    name: `老城${cuisine}馆`,
    cuisine: cuisine,
    reason: `符合你${cuisine}的偏好，人均约¥${budget}`,
    suitable_for: `日常就餐 · 人均¥${budget}`,
  })

  // 最多3个推荐
  return recs.slice(0, 3)
}

// ─── 组件 ───────────────────────────────────────────────────

export function RecommendPage() {
  const [profile, setProfile] = useState<TasteProfile | null>(null)
  const [recentFoods, setRecentFoods] = useState<FoodRecord[]>([])
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null)
  const [locationText, setLocationText] = useState('')
  const [loading, setLoading] = useState(false)
  const [recommendations, setRecommendations] = useState<any[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    supabase.from('taste_profile').select('*').eq('user_id', DEMO_USER_ID).single()
      .then(({ data }) => setProfile(data))

    supabase.from('food_records').select('*').eq('user_id', DEMO_USER_ID)
      .order('date', { ascending: false }).limit(30)
      .then(({ data }) => setRecentFoods(data || []))

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {}
      )
    }
  }, [])

  const handleRecommend = async () => {
    setLoading(true)
    setError('')
    setRecommendations([])

    try {
      const recs = await callLLM(profile, recentFoods, locationText, location)

      if (recs && recs.length > 0) {
        setRecommendations(recs)
      } else {
        // LLM 未返回有效结果 → 本地降级推荐引擎
        const localRecs = generateLocalRecommendation(profile, recentFoods)
        setRecommendations(localRecs)
        if (localRecs.length > 0) {
          setError('⚠️ AI 模型未返回标准格式，已启用本地推荐')
          setTimeout(() => setError(''), 4000)
        }
      }
    } catch (err: any) {
      setRecommendations(generateLocalRecommendation(profile, recentFoods))
      setError(`⚠️ ${err.message || '推荐服务暂时不可用'}，已启用本地推荐`)
      setTimeout(() => setError(''), 4000)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-xl font-bold text-stone-800">✨ 推荐</h1>
        <p className="text-sm text-stone-400 mt-1">基于你的口味和历史记录</p>
      </div>

      {/* 口味档案概览 */}
      {profile && (
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-stone-100">
          <p className="text-xs text-stone-400 mb-2">当前口味档案</p>
          <div className="flex flex-wrap gap-1">
            {profile.cuisine_preferences.map(c => (
              <span key={c} className="px-2 py-0.5 bg-primary-50 text-primary-600 rounded text-xs">{c}</span>
            ))}
            {profile.taste_tags.map(t => (
              <span key={t} className="px-2 py-0.5 bg-amber-50 text-amber-600 rounded text-xs">{t}</span>
            ))}
          </div>
          <p className="text-xs text-stone-400 mt-2">预算：¥{profile.budget_per_meal}/餐</p>
        </div>
      )}

      {/* 位置输入 */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-stone-100">
        <label className="text-xs font-medium text-stone-500 mb-1.5 block">
          📍 当前位置（可选）
        </label>
        <input
          type="text"
          placeholder="例如：沙坪坝、重庆大学、观音桥"
          value={locationText}
          onChange={e => setLocationText(e.target.value)}
          className="w-full rounded-xl border border-stone-200 px-4 py-2.5 text-sm text-stone-800 placeholder:text-stone-300 focus:outline-none focus:ring-2 focus:ring-primary-300"
        />
        {location && (
          <p className="text-xs text-stone-400 mt-1">
            GPS: {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
          </p>
        )}
      </div>

      {/* 推荐按钮 */}
      <button
        onClick={handleRecommend}
        disabled={loading}
        className="w-full bg-gradient-to-r from-primary-500 to-amber-500 hover:from-primary-600 hover:to-amber-600 disabled:opacity-50 text-white font-bold py-4 rounded-2xl shadow-lg transition-all"
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <span className="animate-spin">⚙️</span> AI 推荐分析中...
          </span>
        ) : (
          '🔮 根据我的口味推荐'
        )}
      </button>

      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-600 text-sm">
          {error}
        </div>
      )}

      {/* 推荐结果 */}
      {recommendations.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-stone-500">🎯 推荐结果</h3>
          {recommendations.map((rec: any, i: number) => (
            <div key={i} className="bg-white rounded-2xl p-5 shadow-sm border border-stone-100">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="font-bold text-stone-800">{rec.name}</p>
                  <p className="text-xs text-stone-400 mt-0.5">{rec.cuisine}</p>
                </div>
                <span className="text-lg">🍽️</span>
              </div>
              {rec.reason && (
                <p className="text-sm text-stone-600 mt-2">{rec.reason}</p>
              )}
              {rec.suitable_for && (
                <p className="text-xs text-primary-500 mt-2 bg-primary-50 px-2 py-1 rounded-lg inline-block">
                  {rec.suitable_for}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 最近吃了什么 */}
      {recentFoods.length > 0 && (
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-stone-100">
          <p className="text-xs text-stone-400 mb-2">最近吃的（用于推荐参考）</p>
          <div className="space-y-1.5">
            {recentFoods.slice(0, 5).map(f => (
              <div key={f.id} className="flex justify-between text-sm">
                <span className="text-stone-700">{f.dish_name}</span>
                <span className="text-stone-400 text-xs">{f.date}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
