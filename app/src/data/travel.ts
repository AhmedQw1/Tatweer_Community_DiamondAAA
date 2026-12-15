// Travel data for the "Getting here" planner.
//
// Everything here was checked against public sources on CHECKED_ON (see SOURCES at the bottom).
// Etihad Rail's passenger service is new and its timetable changes often, so every fare is a
// "from" price for one adult, one way, Comfort class, and the page always tells people to confirm
// on etihadrail.ae before they travel. Values marked `sure: false` come from a single source
// or are our own estimate, and the page labels them that way.

type Text = { en: string; ar: string }

export const CHECKED_ON = '2026-12-15'

export type StationId = 'dubai' | 'abu-dhabi' | 'al-dhaid' | 'fujairah' | 'madinat-zayed' | 'liwa' | 'mirfa' | 'dhannah' | 'sila'

export interface Station {
  id: StationId
  name: Text
  /** Approximate position, used only for distances. */
  lat: number
  lng: number
  /** First day passengers can use it. Stations with `sure: false` have only an announced or expected date. */
  opens: string
  sure: boolean
  where: Text
}

export const STATIONS: Record<StationId, Station> = {
  dubai: {
    id: 'dubai', lat: 25.024, lng: 55.194, opens: '2026-09-30', sure: true,
    name: { en: 'Dubai (Al Yalayis)', ar: 'دبي (اليلايس)' },
    where: { en: 'Jumeirah Golf Estates, linked by bridge to the Red Line metro station', ar: 'جميرا جولف استيتس، متصلة بجسر بمحطة المترو على الخط الأحمر' },
  },
  'abu-dhabi': {
    id: 'abu-dhabi', lat: 24.335, lng: 54.545, opens: '2026-06-30', sure: true,
    name: { en: 'Abu Dhabi (MBZ City)', ar: 'أبوظبي (مدينة محمد بن زايد)' },
    where: { en: 'Mohamed Bin Zayed City, about 30 minutes from the city centre', ar: 'مدينة محمد بن زايد، نحو 30 دقيقة من وسط المدينة' },
  },
  'al-dhaid': {
    id: 'al-dhaid', lat: 25.288, lng: 55.88, opens: '2026-09-30', sure: true,
    name: { en: 'Al Dhaid (Sharjah)', ar: 'الذيد (الشارقة)' },
    where: { en: 'Al Dhaid, inland Sharjah', ar: 'الذيد، المنطقة الوسطى في الشارقة' },
  },
  fujairah: {
    id: 'fujairah', lat: 25.19, lng: 56.33, opens: '2026-06-30', sure: true,
    name: { en: 'Fujairah', ar: 'الفجيرة' },
    where: { en: 'Sakamkam, Fujairah', ar: 'سكمكم، الفجيرة' },
  },
  'madinat-zayed': {
    id: 'madinat-zayed', lat: 23.67, lng: 53.72, opens: '2026-11-30', sure: true,
    name: { en: 'Madinat Zayed', ar: 'مدينة زايد' },
    where: { en: 'On Al Dhafra Road. Bus 664 stops about 30 m away and goes to the town bus station', ar: 'على طريق الظفرة. الحافلة 664 تقف على بعد 30 مترًا وتذهب إلى محطة حافلات المدينة' },
  },
  liwa: {
    id: 'liwa', lat: 23.14, lng: 53.79, opens: '2026-11-30', sure: true,
    name: { en: 'Liwa', ar: 'ليوا' },
    where: { en: 'Seeh Al Hadh Street, Mezairaa. Taxis wait at the station, and bus 652 goes to Liwa Square', ar: 'شارع سيح الحاض، مزيرعة. سيارات الأجرة تنتظر عند المحطة، والحافلة 652 تذهب إلى ساحة ليوا' },
  },
  // Announced for 30 Dec 2026, later reported as "early January". Not bookable yet when checked.
  mirfa: {
    id: 'mirfa', lat: 24.09, lng: 53.48, opens: '2027-01-05', sure: false,
    name: { en: 'Al Mirfa', ar: 'المرفأ' },
    where: { en: 'Expected to open in early January 2027', ar: 'يُتوقع افتتاحها مطلع يناير 2027' },
  },
  dhannah: {
    id: 'dhannah', lat: 24.19, lng: 52.6, opens: '2027-01-05', sure: false,
    name: { en: 'Al Dhannah', ar: 'الظنة' },
    where: { en: 'Expected to open in early January 2027', ar: 'يُتوقع افتتاحها مطلع يناير 2027' },
  },
  sila: {
    id: 'sila', lat: 24.06, lng: 51.76, opens: '2027-01-05', sure: false,
    name: { en: 'Al Sila', ar: 'السلع' },
    where: { en: 'Expected to open in early January 2027', ar: 'يُتوقع افتتاحها مطلع يناير 2027' },
  },
}

/** Getting from where you are to your first station. */
export interface Access { station: StationId; min: number; how: 'metro' | 'taxi' | 'drive'; aed: number }

export type OriginId =
  | 'abu-dhabi' | 'auh-airport' | 'al-ain' | 'dubai' | 'dxb-airport' | 'sharjah' | 'ajman' | 'uaq' | 'rak' | 'fujairah' | 'al-dhafra'

export interface Origin { id: OriginId; name: Text; lat: number; lng: number; access: Access | null }

// Access times and costs are our estimates (taxi at the Abu Dhabi day tariff, metro fares rounded up).
export const ORIGINS: Origin[] = [
  { id: 'abu-dhabi', name: { en: 'Abu Dhabi city', ar: 'مدينة أبوظبي' }, lat: 24.4539, lng: 54.3773, access: { station: 'abu-dhabi', min: 35, how: 'taxi', aed: 70 } },
  { id: 'auh-airport', name: { en: 'Zayed International Airport (AUH)', ar: 'مطار زايد الدولي' }, lat: 24.433, lng: 54.651, access: { station: 'abu-dhabi', min: 20, how: 'taxi', aed: 50 } },
  { id: 'al-ain', name: { en: 'Al Ain', ar: 'العين' }, lat: 24.2075, lng: 55.7447, access: { station: 'abu-dhabi', min: 90, how: 'drive', aed: 0 } },
  { id: 'dubai', name: { en: 'Dubai', ar: 'دبي' }, lat: 25.2048, lng: 55.2708, access: { station: 'dubai', min: 40, how: 'metro', aed: 8 } },
  { id: 'dxb-airport', name: { en: 'Dubai International Airport (DXB)', ar: 'مطار دبي الدولي' }, lat: 25.2532, lng: 55.3657, access: { station: 'dubai', min: 60, how: 'metro', aed: 8 } },
  { id: 'sharjah', name: { en: 'Sharjah', ar: 'الشارقة' }, lat: 25.3463, lng: 55.4209, access: { station: 'dubai', min: 70, how: 'taxi', aed: 110 } },
  { id: 'ajman', name: { en: 'Ajman', ar: 'عجمان' }, lat: 25.4052, lng: 55.5136, access: { station: 'dubai', min: 80, how: 'taxi', aed: 130 } },
  { id: 'uaq', name: { en: 'Umm Al Quwain', ar: 'أم القيوين' }, lat: 25.5647, lng: 55.5552, access: { station: 'al-dhaid', min: 50, how: 'drive', aed: 0 } },
  { id: 'rak', name: { en: 'Ras Al Khaimah', ar: 'رأس الخيمة' }, lat: 25.8007, lng: 55.9762, access: { station: 'al-dhaid', min: 60, how: 'drive', aed: 0 } },
  { id: 'fujairah', name: { en: 'Fujairah', ar: 'الفجيرة' }, lat: 25.1288, lng: 56.3265, access: { station: 'fujairah', min: 15, how: 'taxi', aed: 30 } },
  { id: 'al-dhafra', name: { en: 'Already in Al Dhafra', ar: 'أنا في الظفرة' }, lat: 23.66, lng: 53.7, access: { station: 'madinat-zayed', min: 10, how: 'taxi', aed: 15 } },
]

export type DestId = 'liwa' | 'moreeb' | 'madinat-zayed' | 'mirfa' | 'ruwais' | 'sila'

export interface Destination {
  id: DestId
  name: Text
  lat: number
  lng: number
  station: StationId
  /** From the station to the place itself. */
  lastMile: { min: number; aed: number; sure: boolean } | null
  note?: Text
}

export const DESTINATIONS: Destination[] = [
  {
    id: 'liwa', name: { en: 'Liwa Oasis (Mezairaa)', ar: 'واحة ليوا (مزيرعة)' }, lat: 23.135, lng: 53.775, station: 'liwa',
    lastMile: { min: 10, aed: 20, sure: false },
  },
  {
    id: 'moreeb', name: { en: 'Moreeb Dune and Liwa Festival', ar: 'تل مرعب ومهرجان ليوا' }, lat: 22.99, lng: 54.03, station: 'liwa',
    // About AED 50 each way quoted by local drivers (Khaleej Times, via ArabWheels).
    lastMile: { min: 30, aed: 50, sure: true },
    note: { en: 'The road to the dune is paved. You only need a 4x4 and experience to drive on the sand itself.', ar: 'الطريق إلى التل معبّد. تحتاج سيارة دفع رباعي وخبرة فقط للقيادة على الرمل نفسه.' },
  },
  {
    id: 'madinat-zayed', name: { en: 'Madinat Zayed', ar: 'مدينة زايد' }, lat: 23.655, lng: 53.705, station: 'madinat-zayed',
    lastMile: { min: 10, aed: 15, sure: false },
  },
  {
    id: 'mirfa', name: { en: 'Al Mirfa', ar: 'المرفأ' }, lat: 24.105, lng: 53.455, station: 'mirfa',
    lastMile: { min: 10, aed: 20, sure: false },
  },
  {
    id: 'ruwais', name: { en: 'Ruwais and Jebel Dhanna', ar: 'الرويس وجبل الظنة' }, lat: 24.12, lng: 52.7, station: 'dhannah',
    lastMile: { min: 15, aed: 30, sure: false },
  },
  {
    id: 'sila', name: { en: 'Al Sila', ar: 'السلع' }, lat: 24.168, lng: 51.752, station: 'sila',
    lastMile: { min: 10, aed: 20, sure: false },
  },
]

// ---------- Etihad Rail fares (from, one adult, one way) ----------

/** Comfort and Premium "from" fares in AED. Prices are dynamic, so these are the lowest seen. */
export const FARES: { a: StationId; b: StationId; min: number; comfort: number; premium: number }[] = [
  { a: 'dubai', b: 'abu-dhabi', min: 64, comfort: 39, premium: 109 },
  { a: 'fujairah', b: 'abu-dhabi', min: 111, comfort: 55, premium: 120 },
  { a: 'al-dhaid', b: 'abu-dhabi', min: 84, comfort: 59, premium: 149 },
  { a: 'abu-dhabi', b: 'madinat-zayed', min: 52, comfort: 49, premium: 139 },
  { a: 'abu-dhabi', b: 'liwa', min: 80, comfort: 59, premium: 149 },
  { a: 'madinat-zayed', b: 'liwa', min: 26, comfort: 19, premium: 49 },
]

// ---------- Timetables ----------

/** Liwa International Festival timetable: four trains each way, 10 Dec 2026 to 3 Jan 2027. */
export const FESTIVAL_RAIL = { from: '2026-12-10', to: '2027-01-03' }
/** The festival itself (free entry to the main grounds). */
export const FESTIVAL = { from: '2026-12-11', to: '2027-01-02' }

/** Departure times, 24 h. Times past midnight are written as 24:xx so they sort after the evening. */
export const TIMETABLE = {
  festival: {
    'abu-dhabi>liwa': ['08:00', '14:10', '15:25', '17:20'],
    'liwa>abu-dhabi': ['09:40', '19:20', '21:20', '24:55'],
  },
  // Launch timetable from 30 Nov 2026: one train a day. The return time comes from one report only.
  regular: {
    'abu-dhabi>liwa': ['14:25'],
    'liwa>abu-dhabi': ['19:20'],
  },
  // Five trains each way since 30 Sep 2026.
  'dubai>abu-dhabi': ['06:14', '07:14', '13:14', '17:14', '18:14'],
  'abu-dhabi>dubai': ['06:43', '07:43', '12:43', '16:43', '17:43'],
} as const

/** Minutes from Abu Dhabi on the Liwa line. The train calls at Madinat Zayed on the way. */
export const LINE_MIN = { 'madinat-zayed': 52, liwa: 80 } as const

// ---------- Road, bus and taxi ----------

/** Road distance is roughly straight-line distance times this. Checked against Abu Dhabi to Liwa (about 220 km). */
export const ROAD_FACTOR = 1.4
export const ROAD_KMH = 95
/** Special 95, December 2026. */
export const FUEL_AED_PER_L = 3.16
export const CAR_L_PER_100KM = 8.5
/** Abu Dhabi silver taxi, day tariff. Long trips are often agreed as a fixed price instead. */
export const TAXI = { flag: 5, perKm: 1.82 }

/** Intercity buses. Timings come from secondary sources, so the page marks them as "check before you go". */
export const BUS = {
  // Abu Dhabi Central Bus Station > MBZ City > Madinat Zayed > Mezairaa (Liwa).
  x60: { name: 'X60', fare: 35, min: 175, mzMin: 125, departs: ['06:00', '08:30', '11:00', '13:30', '16:00', '18:30'] },
  // Dubai (Ibn Battuta) > Abu Dhabi Central Bus Station, every 20 to 30 minutes, paid with a Nol card.
  e101: { name: 'E101', fare: 25, min: 120 },
}

// ---------- Sources ----------

export const SOURCES: { label: string; url: string }[] = [
  { label: 'Etihad Rail (book tickets)', url: 'https://www.etihadrail.ae/' },
  { label: 'Liwa International Festival: Plan your visit', url: 'https://liwainternationalfestival.ae/en/plan-your-visit' },
  { label: 'Khaleej Times: bookings open for Liwa and Madinat Zayed (29 Nov 2026)', url: 'https://www.khaleejtimes.com/uae/transport/etihad-rail-opens-ticket-bookings-for-liwa-madinat-zayed-stations-from-abu-dhabi' },
  { label: 'Emirates 24|7: Liwa and Madinat Zayed stations travel guide', url: 'https://www.emirates247.com/uae-guide/etihad-rail-opens-liwa-and-madinat-zayed-stations-ticket-prices-timings-and-travel-guide/8289' },
  { label: 'The National: Liwa Festival 2027 guide (14 Dec 2026)', url: 'https://www.thenationalnews.com/lifestyle/things-to-do/2026/12/14/liwa-festival-2027-ultimate-guide-to-tickets-things-to-do-and-how-to-get-there/' },
  { label: 'The National: two Al Dhafra stations open (27 Nov 2026)', url: 'https://www.thenationalnews.com/news/uae/2026/11/27/etihad-rail-opens-two-al-dhafra-stations-ready-for-liwa-international-festival/' },
  { label: 'Gulf News: Dubai to Abu Dhabi fares, timings and station', url: 'https://gulfnews.com/living-in-uae/transport/etihad-rail-dubai-abu-dhabi-tickets-fares-timings-1.500687764' },
  { label: "What's On: Etihad Rail ticket prices", url: 'https://whatson.ae/2026/10/how-much-are-etihad-rail-tickets/' },
  { label: 'Gulf News: remaining station opening dates', url: 'https://gulfnews.com/uae/transport/etihad-rail-expansion-when-will-the-remaining-passenger-stations-open-1.500619139' },
  { label: 'ArabWheels: Liwa Festival by train, fares and taxi costs', url: 'https://www.arabwheels.ae/blog/liwa-festival-by-train-fares-timings/' },
  { label: 'Abu Dhabi Mobility: taxi fares', url: 'https://admobility.gov.ae/en/taxi-fares' },
  { label: 'Khaleej Times: UAE fuel prices, December 2026', url: 'https://www.khaleejtimes.com/business/energy/uae-petrol-diesel-prices-december-2026-announced' },
  { label: 'UAE Travel Hub: Western Region buses (X60, X62)', url: 'https://uaetravelhub.com/abu-dhabi-western-region-buses/' },
]
