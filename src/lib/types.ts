// 类型定义
export interface FoodRecord {
  id: string
  user_id: string
  date: string
  restaurant_name: string
  dish_name: string
  amount: number | null
  calories: number | null
  notes: string | null
  created_at: string
}

export interface ExpenseRecord {
  id: string
  user_id: string
  date: string
  amount: number
  category: '外卖' | '堂食' | '购物' | '交通' | '其他'
  payment_method: '微信' | '支付宝' | '现金'
  notes: string | null
  created_at: string
}

export interface TasteProfile {
  id: string
  user_id: string
  cuisine_preferences: string[]
  taste_tags: string[]
  budget_per_meal: number
  created_at: string
  updated_at: string
}
