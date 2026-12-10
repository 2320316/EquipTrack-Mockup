import { SEED_ITEMS } from '../src/data/seed.js'
import { writeFileSync } from 'node:fs'

const q = (v) => (v == null ? 'null' : typeof v === 'number' ? v : `'${String(v).replace(/'/g, "''")}'`)
const cols = ['id', 'name', 'category', 'org', 'price_per_day', 'status', 'condition', 'description', 'qr_code', 'photo']
const values = SEED_ITEMS.map((i) => `(${cols.map((c) => q(c === 'status' ? 'available' : i[c])).join(', ')})`).join(',\n')
writeFileSync('supabase/seed.sql', `insert into items (${cols.join(', ')}) values\n${values}\non conflict (id) do nothing;\n`)
console.log(`Wrote supabase/seed.sql with ${SEED_ITEMS.length} items`)
