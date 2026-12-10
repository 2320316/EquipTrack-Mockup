// status: available | reserved | borrowed | surrendered | retired
const rows = [
  ['Digital Oscilloscope 100MHz', 'Electronics', 'ECE Laboratory', 80, 'available', 'Very good', '2-channel bench scope with probes.'],
  ['Bench Power Supply 30V/5A', 'Electronics', 'ECE Laboratory', 50, 'available', 'Good', 'Adjustable DC supply with current limit.'],
  ['Digital Multimeter', 'Electronics', 'ECE Laboratory', 20, 'available', 'Good', 'Auto-ranging, comes with leads.'],
  ['Soldering Station', 'Electronics', 'Robotics Club', 30, 'borrowed', 'Good', 'Temperature-controlled, 3 spare tips.'],
  ['ESP32 DevKit Bundle', 'Electronics', 'Robotics Club', 25, 'available', 'Very good', 'ESP32 board, breadboard, jumper wires.'],
  ['FPGA Development Board', 'Electronics', 'ECE Laboratory', 60, 'reserved', 'Good', 'Entry-level FPGA kit with USB programmer.'],
  ['Logic Analyzer 8-Channel', 'Electronics', 'ECE Laboratory', 35, 'available', 'Good', 'USB logic analyzer with clips.'],
  ['Arduino Starter Kit', 'Electronics', 'IEEE Student Branch', 25, 'available', 'Good', 'Uno board, sensors, LEDs, resistors.'],
  ['T-Square 36"', 'Drafting', 'Drafting Room', 10, 'available', 'Fair', 'Aluminum T-square for plates.'],
  ['Drafting Set (Compass & Dividers)', 'Drafting', 'Drafting Room', 15, 'available', 'Good', 'Full set in a hard case.'],
  ['Drawing Board A2', 'Drafting', 'Drafting Room', 20, 'borrowed', 'Good', 'Portable board with parallel ruler.'],
  ['Engineer\'s Scale Ruler', 'Drafting', 'Drafting Room', 8, 'available', 'Very good', 'Triangular scale, 6 faces.'],
  ['Digital Caliper 150mm', 'Measurement', 'Mechanical Lab', 15, 'available', 'Very good', 'Metric/inch, 0.01mm resolution.'],
  ['Laser Distance Meter', 'Measurement', 'Civil Engineering Dept.', 25, 'available', 'Good', 'Up to 40m range.'],
  ['Surveying Tripod', 'Measurement', 'Civil Engineering Dept.', 20, 'reserved', 'Fair', 'Adjustable aluminum tripod.'],
  ['Crimping Tool Set', 'Lab tools', 'Robotics Club', 15, 'available', 'Good', 'Ratcheting crimper with assorted terminals.'],
  ['Hand Tool Kit', 'Lab tools', 'Mechanical Lab', 18, 'available', 'Good', 'Screwdrivers, pliers, hex keys, wrench.'],
  ['Heat Gun', 'Lab tools', 'Mechanical Lab', 20, 'available', 'Good', 'Two heat settings, nozzle attachments.'],
  ['Safety Goggles', 'Safety', 'ECE Laboratory', 5, 'available', 'Good', 'Anti-fog, fits over glasses.'],
  ['Lab Coat (M)', 'Safety', 'Chemistry Dept.', 5, 'available', 'Good', 'Medium, cotton blend.'],
]

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

export const SEED_ITEMS = rows.map(([name, category, org, price_per_day, status, condition, description], i) => ({
  id: slug(name),
  name,
  category,
  org,
  price_per_day,
  status,
  condition,
  description,
  qr_code: `EQT-${String(i + 1).padStart(4, '0')}`,
  photo: `/items/${slug(name)}.svg`,
}))

export const CATEGORIES = ['Electronics', 'Drafting', 'Measurement', 'Lab tools', 'Safety']
