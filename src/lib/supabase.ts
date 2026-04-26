// 每食记 · Supabase 配置
// 复用 Wonderland 的 Supabase 项目
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://bktxjgzawjfngetpvyyi.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJrdHhqZ3phd2pmbmdldHB2eXlpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU4NDY1MzEsImV4cCI6MjA5MTQyMjUzMX0.GfrWsYxGYYZzMfHoD-gSqt-f6biBSvI7AZOxfRMNZdo'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Demo 模式：硬编码用户 ID，等登录功能做好后替换
export const DEMO_USER_ID = '00000000-0000-0000-0000-000000000001'
