// Campus pickup logistics and student-facing kit checklists derived from org & item data.
export const LAB_LOGISTICS = {
  'ECE Laboratory': {
    room: "Eng'g Bldg, Room 304",
    hours: 'Mon–Sat, 8:00 AM – 5:00 PM',
    note: 'Bring your school ID. Counter test available before leaving.',
  },
  'Robotics Club': {
    room: 'MakerSpace Hall, Room B12',
    hours: 'Mon–Fri, 9:00 AM – 6:00 PM',
    note: 'Officer on duty verifies tips, boards, and cables at handoff.',
  },
  'Drafting Room': {
    room: "Archi & Eng'g Annex, Room 202",
    hours: 'Mon–Sat, 7:30 AM – 5:30 PM',
    note: 'Check straightedge & ruler alignment at pickup.',
  },
  'Mechanical Lab': {
    room: 'ME Workshop, Room 105',
    hours: 'Mon–Fri, 8:00 AM – 5:00 PM',
    note: 'Closed-toe shoes required inside the workshop.',
  },
  'Civil Engineering Dept.': {
    room: 'CE Survey Room 110',
    hours: 'Mon–Fri, 8:00 AM – 4:30 PM',
    note: 'Inspect tripod locks and battery level before signing out.',
  },
  'Chemistry Dept.': {
    room: 'Science Wing, Room 201',
    hours: 'Mon–Fri, 8:00 AM – 5:00 PM',
    note: 'Clean & dry PPE required on return.',
  },
  'IEEE Student Branch': {
    room: 'Student Hub, Room 208',
    hours: 'Mon–Fri, 10:00 AM – 5:00 PM',
    note: 'Kit components are counted together at pickup and return.',
  },
}

const DEFAULT_LOGISTICS = {
  room: 'Campus Equipment Counter',
  hours: 'Mon–Fri, 8:00 AM – 5:00 PM',
  note: 'Bring your school ID and scan the QR tag at the counter.',
}

export function getLabLogistics(org) {
  return LAB_LOGISTICS[org] ?? DEFAULT_LOGISTICS
}

export function getKitChecklist(item) {
  if (!item) return []
  const desc = (item.description || '').toLowerCase()
  const list = ['Main unit & QR asset tag']
  if (desc.includes('probe')) list.push('Oscilloscope probes (2x)')
  if (desc.includes('lead')) list.push('Test leads')
  if (desc.includes('tip')) list.push('Spare soldering tips (3x) & stand')
  if (desc.includes('cable') || desc.includes('usb') || desc.includes('programmer')) list.push('USB / programmer cable')
  if (desc.includes('breadboard') || desc.includes('jumper')) list.push('Breadboard & jumper wires')
  if (desc.includes('clip')) list.push('Logic grabber clips')
  if (desc.includes('sensor')) list.push('Starter board & sensor pack')
  if (desc.includes('case')) list.push('Hard protective case')
  if (desc.includes('nozzle')) list.push('Nozzle attachments')
  if (desc.includes('ruler')) list.push('Parallel bar & ruler lock')
  if (list.length === 1) list.push('Visual condition check (no cracks or missing caps)')
  return list
}

// Compute real availability summary for an item from active bookings [{start_date, end_date, status}].
export function getAvailabilitySummary(item, bookings = [], now, addDaysFn, overlapsFn, fmtFn) {
  if (item.status === 'retired') return { availableToday: false, label: 'Retired', tone: 'muted' }
  if (item.status === 'surrendered') return { availableToday: false, label: 'Inspecting return', tone: 'muted' }

  const active = bookings.filter((b) => b.status === 'reserved' || b.status === 'borrowed')
  const blockedRanges = active.map((b) => ({
    start: b.start_date,
    end: b.status === 'borrowed' && b.end_date < now ? now : b.end_date,
    status: b.status,
  }))

  const isDayBlocked = (day) => blockedRanges.some((r) => overlapsFn(r.start, r.end, day, day))

  if (!isDayBlocked(now)) {
    const nextBooking = blockedRanges
      .filter((r) => r.start > now)
      .sort((a, b) => a.start.localeCompare(b.start))[0]
    if (nextBooking) {
      return {
        availableToday: true,
        label: `Free until ${fmtFn(addDaysFn(nextBooking.start, -1))}`,
        tone: 'ok',
      }
    }
    return { availableToday: true, label: 'Free today', tone: 'ok' }
  }

  // Find earliest unbooked day within the next 60 days
  let probe = addDaysFn(now, 1)
  for (let i = 0; i < 60; i++) {
    if (!isDayBlocked(probe)) {
      return {
        availableToday: false,
        nextFree: probe,
        label: `Next free ${fmtFn(probe)}`,
        tone: 'soon',
      }
    }
    probe = addDaysFn(probe, 1)
  }
  return { availableToday: false, label: 'Booked ahead', tone: 'late' }
}

export function nextFreeDate(bookings = [], now, addDaysFn, overlapsFn) {
  const active = bookings.filter((b) => b.status === 'reserved' || b.status === 'borrowed')
  const isDayBlocked = (day) =>
    active.some((b) => {
      const end = b.status === 'borrowed' && b.end_date < now ? now : b.end_date
      return overlapsFn(b.start_date, end, day, day)
    })

  let probe = now
  for (let i = 0; i < 60; i++) {
    if (!isDayBlocked(probe)) return probe
    probe = addDaysFn(probe, 1)
  }
  return now
}
