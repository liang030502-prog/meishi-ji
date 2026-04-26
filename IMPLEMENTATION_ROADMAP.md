# 每食记 · 实现路线图

> 📅 版本：v0.1 Demo · 编写日期：2026-04-15
> 目标读者：开发团队 · 详细到可执行

---

## 📦 项目信息

| 项目 | 路径 |
|------|------|
| 项目根目录 | `D:\OpenClaw\workspace\projects\meishi-ji\` |
| 代码仓库 | 本地开发，暂不提交 Git |
| 依赖管理 | npm / pnpm |

---

## 🚀 第一阶段：基础设施（Day 1，今天）

### 1.1 创建 Supabase 数据表

**目标：** 在 Wonderland 的 Supabase 项目中创建 3 张数据表。

**执行步骤：**

#### Step 1：连接 Supabase

1. 打开 [Supabase Dashboard](https://supabase.com/dashboard)
2. 进入 Wonderland 项目
3. 进入左侧菜单：**Table Editor** → 点击 **New table**

#### Step 2：创建 `food_records` 表

在 SQL Editor 中执行以下 SQL：

```sql
-- 创建饮食记录表
CREATE TABLE food_records (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  date DATE NOT NULL,
  restaurant_name TEXT NOT NULL,
  dish_name TEXT NOT NULL,
  amount NUMERIC(10,2) NOT NULL,
  calories INTEGER,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引，加速按日期和用户查询
CREATE INDEX idx_food_records_user_date ON food_records(user_id, date);

-- 开启 RLS
ALTER TABLE food_records ENABLE ROW LEVEL SECURITY;

-- RLS 策略：只有本人能读写自己的数据
CREATE POLICY "Users can manage own food records"
  ON food_records
  FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
```

#### Step 3：创建 `expense_records` 表

```sql
-- 创建账单记录表
CREATE TABLE expense_records (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  date DATE NOT NULL,
  amount NUMERIC(10,2) NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('外卖', '堂食', '购物', '交通', '其他')),
  payment_method TEXT CHECK (payment_method IN ('微信', '支付宝', '现金')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_expense_records_user_date ON expense_records(user_id, date);

-- 开启 RLS
ALTER TABLE expense_records ENABLE ROW LEVEL SECURITY;

-- RLS 策略
CREATE POLICY "Users can manage own expense records"
  ON expense_records
  FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
```

#### Step 4：创建 `taste_profile` 表

```sql
-- 创建口味档案表
CREATE TABLE taste_profile (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,  -- 每用户只有一条
  cuisine_preferences TEXT[] DEFAULT '{}',
  taste_tags TEXT[] DEFAULT '{}',
  budget_per_meal INTEGER DEFAULT 50,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 开启 RLS
ALTER TABLE taste_profile ENABLE ROW LEVEL SECURITY;

-- RLS 策略
CREATE POLICY "Users can manage own taste profile"
  ON taste_profile
  FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
```

**产出确认：** ✅ 3 张表创建完成，RLS 已开启

---

### 1.2 初始化 React 项目

**目标：** 用 Vite 创建 React + TypeScript 项目，安装所有依赖。

**执行步骤：**

#### Step 1：创建项目

```bash
cd D:\OpenClaw\workspace\projects\meishi-ji
npm create vite@latest . -- --template react-ts
```

> 如果提示目录已存在，先删除再创建：
> ```bash
> rm -rf meishi-ji && npm create vite@latest meishi-ji -- --template react-ts
> cd meishi-ji
> ```

#### Step 2：安装依赖

```bash
# 核心依赖
npm install @supabase/supabase-js framer-motion react-router-dom

# Tailwind CSS
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

#### Step 3：配置 Tailwind CSS

编辑 `tailwind.config.js`：

```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
```

编辑 `src/index.css`（替换内容）：

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  @apply bg-gray-50 text-gray-900;
}
```

#### Step 4：配置 Supabase 客户端

创建 `src/lib/supabase.ts`：

```typescript
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://your-project.supabase.co'  // TODO: 替换为 Wonderland 项目 URL
const supabaseAnonKey = 'your-anon-key'                  // TODO: 替换为 anon key

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Demo 阶段使用的硬编码 user_id（后续替换为真实登录用户）
export const DEMO_USER_ID = '00000000-0000-0000-0000-000000000000'
```

#### Step 5：创建基础路由结构

创建 `src/App.tsx`：

```tsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import DiaryPage from './pages/DiaryPage'
import AddFoodPage from './pages/AddFoodPage'
import AddExpensePage from './pages/AddExpensePage'
import ProfilePage from './pages/ProfilePage'
import ReportPage from './pages/ReportPage'
import RecommendPage from './pages/RecommendPage'
import Layout from './components/Layout'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<DiaryPage />} />
          <Route path="add-food" element={<AddFoodPage />} />
          <Route path="add-expense" element={<AddExpensePage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="report" element={<ReportPage />} />
          <Route path="recommend" element={<RecommendPage />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
```

**Day 1 产出：**
- ✅ 项目目录 `D:\OpenClaw\workspace\projects\meishi-ji\` 已创建
- ✅ 3 张 Supabase 表已创建，RLS 已配置
- ✅ React + TypeScript + Tailwind 项目可运行（`npm run dev`）

---

## 📝 第二阶段：基础功能（Day 2，明天）

### 2.1 饮食录入页面（/add-food）

**目标：** 用户可以录入一条饮食记录。

**文件：** `src/pages/AddFoodPage.tsx`

**组件结构：**

```
AddFoodPage
├── Header（标题：记录饮食）
├── Form（表单）
│   ├── DatePicker（日期选择，默认今天）
│   ├── TextInput（餐厅名称）
│   ├── TextInput（菜品名称）
│   ├── NumberInput（金额，元）
│   ├── NumberInput（热量，千卡，可选）
│   └── TextArea（备注，可选）
├── SubmitButton（保存按钮）
└── SuccessMessage（保存成功提示）
```

**核心代码逻辑：**

```typescript
// 提交表单
async function handleSubmit(e: FormEvent) {
  e.preventDefault()
  
  const { error } = await supabase.from('food_records').insert({
    user_id: DEMO_USER_ID,
    date: selectedDate,
    restaurant_name: restaurantName,
    dish_name: dishName,
    amount: Number(amount),
    calories: calories ? Number(calories) : null,
    notes: notes || null,
  })

  if (error) {
    alert('保存失败：' + error.message)
    return
  }

  // 成功，跳转到日报页
  navigate('/')
}
```

**验收标准：**
- [ ] 表单可以填写并提交
- [ ] 提交后数据写入 Supabase
- [ ] 成功后跳转到日报页
- [ ] 错误时显示友好提示

---

### 2.2 日报页面（/diary）

**目标：** 显示当天的饮食记录和支出汇总。

**文件：** `src/pages/DiaryPage.tsx`

**数据查询逻辑：**

```typescript
// 获取今天的日期
const today = new Date().toISOString().split('T')[0]

// 查询今日饮食记录
const { data: foodRecords } = await supabase
  .from('food_records')
  .select('*')
  .eq('user_id', DEMO_USER_ID)
  .eq('date', today)
  .order('created_at', { ascending: false })

// 查询今日支出记录
const { data: expenseRecords } = await supabase
  .from('expense_records')
  .select('*')
  .eq('user_id', DEMO_USER_ID)
  .eq('date', today)

// 计算今日总支出
const totalFoodAmount = foodRecords?.reduce((sum, r) => sum + Number(r.amount), 0) || 0
const totalExpenseAmount = expenseRecords?.reduce((sum, r) => sum + Number(r.amount), 0) || 0
const totalToday = totalFoodAmount + totalExpenseAmount
```

**UI 结构：**

```
DiaryPage
├── Header（今日日期 + 星期几）
├── SummaryCard（今日汇总）
│   ├── 总支出金额（大字显示）
│   ├── 饮食支出
│   └── 其他支出
├── FoodSection（饮食记录列表）
│   └── FoodCard（每条记录：餐厅名 · 菜品名 · 金额）
├── ExpenseSection（支出记录列表，可选）
│   └── ExpenseCard（每条记录：分类 · 金额）
└── EmptyState（无记录时的提示）
```

**验收标准：**
- [ ] 显示今日日期（如：4月15日 周二）
- [ ] 展示饮食列表（餐厅名 · 菜品名 · 金额）
- [ ] 展示当日支出汇总
- [ ] 无记录时显示空状态提示

---

### 2.3 账单录入页面（/add-expense）

**目标：** 录入非餐饮支出（外卖、购物、交通等）。

**文件：** `src/pages/AddExpensePage.tsx`

**表单字段：**

| 字段 | 类型 | 说明 |
|------|------|------|
| date | date picker | 日期，默认今天 |
| amount | number | 金额（元） |
| category | select | 外卖/堂食/购物/交通/其他 |
| payment_method | select | 微信/支付宝/现金 |
| notes | textarea | 备注（可选） |

**提交逻辑：**

```typescript
const { error } = await supabase.from('expense_records').insert({
  user_id: DEMO_USER_ID,
  date: selectedDate,
  amount: Number(amount),
  category: selectedCategory,
  payment_method: selectedPaymentMethod,
  notes: notes || null,
})
```

**验收标准：**
- [ ] 分类下拉菜单可选择
- [ ] 支付方式下拉菜单可选择
- [ ] 提交后数据写入 Supabase
- [ ] 成功后跳转日报页

---

## 👤 第三阶段：档案和统计（Day 3，后天）

### 3.1 口味档案页面（/profile）

**目标：** 让用户设置口味偏好，用于 LLM 推荐。

**文件：** `src/pages/ProfilePage.tsx`

**表单设计：**

```
ProfilePage
├── Header（标题：口味档案）
├── CuisinePreferences（多选菜系）
│   ├── 川菜 ☑️  湘菜 ☐  粤菜 ☐
│   ├── 日料 ☐  韩餐 ☐  西餐 ☐
│   └── 东南亚 ☑️  其他 ☐
├── TasteTags（多选口味标签）
│   ├── 辣 ☑️  清淡 ☐  甜 ☐
│   ├── 海鲜 ☐  素食 ☐  烧烤 ☐
│   └── 火锅 ☑️  甜品 ☐
├── BudgetSlider（人均预算滑块）
│   └── 30 ──●─────────── 200+ 元
└── SaveButton（保存按钮）
```

**数据操作（Upsert 模式）：**

```typescript
// upsert：不存在则插入，存在则更新
const { error } = await supabase
  .from('taste_profile')
  .upsert({
    user_id: DEMO_USER_ID,
    cuisine_preferences: selectedCuisines,
    taste_tags: selectedTags,
    budget_per_meal: budget,
    updated_at: new Date().toISOString(),
  }, {
    onConflict: 'user_id'  // 如果 user_id 重复则更新
  })
```

**验收标准：**
- [ ] 多选菜系可勾选
- [ ] 多选口味标签可勾选
- [ ] 预算滑块可拖动
- [ ] 保存后更新 Supabase
- [ ] 页面加载时显示已有档案

---

### 3.2 周报页面（/report）

**目标：** 展示过去 7 天的统计数据。

**文件：** `src/pages/ReportPage.tsx`

**数据查询：**

```typescript
// 计算最近7天的日期范围
const endDate = new Date()
const startDate = new Date()
startDate.setDate(startDate.getDate() - 6)

const { data: foodRecords } = await supabase
  .from('food_records')
  .select('*')
  .eq('user_id', DEMO_USER_ID)
  .gte('date', startDate.toISOString().split('T')[0])
  .lte('date', endDate.toISOString().split('T')[0])

const { data: expenseRecords } = await supabase
  .from('expense_records')
  .select('*')
  .eq('user_id', DEMO_USER_ID)
  .gte('date', startDate.toISOString().split('T')[0])
  .lte('date', endDate.toISOString().split('T')[0])
```

**UI 结构：**

```
ReportPage
├── Header（标题：本周报告 · 4月9日-4月15日）
├── SummaryCards（汇总卡片）
│   ├── 总饮食次数：12次
│   ├── 总支出金额：¥886
│   └── 日均支出：¥126.6
├── BarChart（柱状图 - 每日支出金额）
│   └── 7根柱子，代表7天
├── PieChart（饼图 - 支出分类占比）
│   ├── 外卖 45%
│   ├── 堂食 30%
│   └── 购物 25%
└── DailyList（每日详情列表）
    ├── 周一：饮食3次，支出¥120
    ├── 周二：饮食2次，支出¥85
    └── ...
```

**图表方案：** 使用 Tailwind 纯 CSS 绘制简单柱状图，不引入额外图表库（保持轻量）。

**验收标准：**
- [ ] 显示过去7天的数据
- [ ] 柱状图展示每日支出
- [ ] 饼图/分类展示支出占比
- [ ] 每日详情列表可折叠/展开

---

## 🤖 第四阶段：LLM 推荐（Day 4，第四天）

### 4.1 推荐页面（/recommend）

**目标：** 基于用户档案 + 位置，调用 LLM 推荐餐厅。

**文件：** `src/pages/RecommendPage.tsx`

**文件：** `src/lib/siliconflow.ts`（调用 SiliconFlow API）

**地理位置获取：**

```typescript
function getUserLocation(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('浏览器不支持定位'))
      return
    }
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        })
      },
      (error) => reject(error)
    )
  })
}
```

**读取用户档案：**

```typescript
const { data: profile } = await supabase
  .from('taste_profile')
  .select('*')
  .eq('user_id', DEMO_USER_ID)
  .single()

const { data: recentFoods } = await supabase
  .from('food_records')
  .select('restaurant_name, dish_name')
  .eq('user_id', DEMO_USER_ID)
  .order('created_at', { ascending: false })
  .limit(5)
```

**LLM 调用函数：**

```typescript
// src/lib/siliconflow.ts
const SILICONFLOW_API_KEY = 'your-api-key'  // TODO: 填入 SiliconFlow API Key
const MODEL = 'qwen2.5-7B-Instruct'

interface RecommendResponse {
  restaurants: Array<{
    name: string
    cuisine: string
    reason: string
    address?: string
  }>
}

async function getRecommendations(
  cuisinePreferences: string[],
  tasteTags: string[],
  budgetPerMeal: number,
  recentDishes: string[],
  location: { lat: number; lng: number }
): Promise<RecommendResponse> {
  const prompt = `你是一个美食推荐助手。用户信息：
- 口味偏好：${cuisinePreferences.join(', ')}（菜系）
- 口味标签：${tasteTags.join(', ')}
- 人均预算：${budgetPerMeal}元
- 最近吃的：${recentDishes.join(', ')}（最近5条饮食记录）
- 当前位置：${location.lat}, ${location.lng}（经纬度）

请推荐2-3个适合的餐厅，说明推荐理由。必须包含餐厅名称、菜系、适合原因。`

  const response = await fetch('https://api.siliconflow.cn/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${SILICONFLOW_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: 'user', content: prompt }],
      stream: false,
    }),
  })

  const data = await response.json()
  const content = data.choices?.[0]?.message?.content || ''
  
  // 解析返回结果（简单的字符串解析，实际可用 JSON mode）
  // 这里需要根据实际返回格式做适配
  return parseRecommendation(content)
}
```

**UI 结构：**

```
RecommendPage
├── Header（标题：智能推荐）
├── LocationBanner（位置信息）
│   └── 📍 北京市海淀区西二旗
├── TasteSummary（口味档案摘要）
│   ├── 喜欢的菜系：川菜、日料
│   ├── 口味标签：辣、清淡
│   └── 人均预算：80元
├── RecommendButton（"帮我推荐"按钮）
│   └── 点击后显示 loading 状态
├── LoadingState（加载中）
│   └── "正在为您搜索附近的优质餐厅..."
├── ResultCards（推荐结果卡片）
│   ├── RestaurantCard × 2-3
│   │   ├── 餐厅名称（大字）
│   │   ├── 菜系标签
│   │   ├── 推荐理由
│   │   └── 地址（可选）
└── ErrorState（定位失败/API失败时的提示）
```

**验收标准：**
- [ ] 点击"帮我推荐"前显示位置和口味摘要
- [ ] 定位成功后才调用 LLM
- [ ] 加载中显示 loading 状态（3-5秒）
- [ ] 返回 2-3 个推荐餐厅卡片
- [ ] 定位失败时显示友好提示

---

## ⚙️ 技术机制详解

### Supabase 认证（Demo 阶段）

**当前方案：** 硬编码 user_id

```typescript
// src/lib/supabase.ts
export const DEMO_USER_ID = '00000000-0000-0000-0000-000000000000'
```

**生产环境方案：** 接入微信授权

1. 用户点击"微信登录"
2. 调用微信 OAuth2.0 授权
3. 获取 openid 作为 user_id
4. 存入 Supabase auth.users

### RLS 规则详解

RLS（Row Level Security）确保数据隔离：

```sql
-- food_records 的 RLS 策略
CREATE POLICY "Users can manage own food records"
  ON food_records
  FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid())
```

含义：**只有当记录的行 user_id 等于当前登录用户的 auth.uid() 时，才能读取或写入。**

> 注意：Demo 阶段使用硬编码 user_id，不经过 auth.uid() 验证。生产环境必须接入真实认证。

### LLM 联网搜索降级方案

如果 SiliconFlow 不支持 web_search 工具：

```typescript
// 降级为本地推荐（不需要联网）
async function getLocalRecommendations(
  cuisinePreferences: string[],
  tasteTags: string[],
  budgetPerMeal: number
): Promise<RecommendResponse> {
  // 根据口味档案做简单规则匹配
  const candidates = [
    { name: '西二旗川菜馆', cuisine: '川菜', reason: '符合您的川菜偏好' },
    { name: '日式居酒屋', cuisine: '日料', reason: '人均80元，日料爱好者首选' },
    // ... 更多候选餐厅
  ]
  
  // 过滤符合预算的
  return candidates.filter(r => r.budget <= budgetPerMeal).slice(0, 3)
}
```

---

## 📋 开发检查清单

### Day 1 ✅
- [ ] Supabase 3张表创建完成
- [ ] React 项目初始化
- [ ] Tailwind 配置完成
- [ ] 路由结构搭建完成
- [ ] `npm run dev` 可正常运行

### Day 2 ⬜
- [ ] 饮食录入页面 `/add-food`
- [ ] 日报页面 `/diary`
- [ ] 账单录入页面 `/add-expense`
- [ ] 页面间跳转正常
- [ ] 数据成功写入 Supabase

### Day 3 ⬜
- [ ] 口味档案页面 `/profile`
- [ ] 周报页面 `/report`
- [ ] 简单图表展示
- [ ] Upsert 功能正常

### Day 4 ⬜
- [ ] 推荐页面 `/recommend`
- [ ] 地理位置获取
- [ ] SiliconFlow API 调用
- [ ] 推荐结果渲染

### Day 5-7 ⬜
- [ ] 样式美化
- [ ] 响应式适配（手机端）
- [ ] Loading/Error 状态完善
- [ ] 修复已知 Bug
- [ ] 测试数据录入流程

---

## 🔧 常见问题

**Q: npm install 报错？**
> 检查 Node.js 版本，建议 v18+。执行 `node -v` 查看版本。

**Q: Supabase 连接失败？**
> 检查 URL 和 anon key 是否正确。确认网络可以访问 Supabase。

**Q: Tailwind 样式不生效？**
> 确认 `src/index.css` 顶部有 `@tailwind` 指令。执行 `npm run dev` 重启。

**Q: SiliconFlow API 调用失败？**
> 检查 API Key 是否有效。查看浏览器控制台 Network 面板的请求详情。

---

*路线图版本：v0.1 · 如有调整另行通知*
