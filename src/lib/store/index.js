import { supabase } from '../supabase.js'
import * as local from './local.js'
import * as remote from './supabase.js'

export const store = supabase ? remote : local
export const usingSupabase = Boolean(supabase)
