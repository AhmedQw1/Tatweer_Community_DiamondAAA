export type Tier = 'registered' | 'verified' | 'producer'
export type CategoryId = 'food' | 'crafts' | 'heritage' | 'nature' | 'stay' | 'events'
export type AreaId = 'liwa' | 'madinat-zayed' | 'ghayathi' | 'mirfa' | 'ruwais' | 'jebel-dhanna' | 'delma' | 'sila'
type Text = { en: string; ar: string }

export interface Place {
  id: string
  category: CategoryId
  area: AreaId
  lat: number
  lng: number
  tier?: Tier
  date?: string
  whatsapp?: string
  name: Text
  text: Text
  /** Small cover photo for cards. Vendors' full photos load from Firestore when the place is opened. */
  thumb?: string
  /** A licensed photo of a public place, with its credit. */
  photo?: PlacePhoto
}

export interface PlacePhoto {
  src: string
  /** What the photo shows, when it isn't exactly this place (for example, the wider area). */
  caption?: Text
  author: string
  license: string
  /** The photo's page on Wikimedia Commons, with the full credit and licence. */
  source: string
}

export const CATEGORIES: { id: CategoryId; icon: 'food' | 'crafts' | 'landmark' | 'leaf' | 'bed' | 'calendar' }[] = [
  { id: 'food', icon: 'food' },
  { id: 'crafts', icon: 'crafts' },
  { id: 'heritage', icon: 'landmark' },
  { id: 'nature', icon: 'leaf' },
  { id: 'stay', icon: 'bed' },
  { id: 'events', icon: 'calendar' },
]

export const AREAS: AreaId[] = ['liwa', 'madinat-zayed', 'ghayathi', 'mirfa', 'ruwais', 'jebel-dhanna', 'delma', 'sila']

export const CATEGORY_ICON = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.icon])) as Record<CategoryId, (typeof CATEGORIES)[number]['icon']>

// Demo catalogue: real regions, approximate coordinates, made-up businesses.
// Replace with verified vendor data from the backend later.
type Row = [id: string, category: CategoryId, area: AreaId, lat: number, lng: number, tier: Tier | '', en: string, ar: string, enText: string, arText: string, date?: string]

const ROWS: Row[] = [
  // Food
  ['liwa-date-house', 'food', 'liwa', 23.135, 53.775, 'producer', 'Liwa Date House', 'بيت تمر ليوا', 'Family-run farm shop selling fresh Khalas and Fardh dates and date syrup.', 'متجر مزرعة عائلي يبيع تمر الخلاص والفرض الطازج ودبس التمر.'],
  ['dune-bread-bakery', 'food', 'liwa', 23.152, 53.79, 'verified', 'Dune Bread Bakery', 'مخبز خبز الكثبان', 'Warm regag and khameer bread baked each morning in a clay oven.', 'خبز رقاق وخمير طازج يُخبز كل صباح في تنور طيني.'],
  ['oasis-coffee-corner', 'food', 'madinat-zayed', 23.655, 53.705, 'registered', 'Oasis Coffee Corner', 'ركن قهوة الواحة', 'Arabic coffee with cardamom and saffron, poured from a dallah.', 'قهوة عربية بالهيل والزعفران تُصبّ من الدلّة.'],
  ['harvest-kitchen', 'food', 'madinat-zayed', 23.661, 53.715, 'verified', 'Al Dhafra Harvest Kitchen', 'مطبخ حصاد الظفرة', 'Machboos and harees, cooked the way families here make them at home.', 'مجبوس وهريس كما تطبخه بيوت المنطقة.'],
  ['fisher-table', 'food', 'mirfa', 24.105, 53.455, 'verified', "Fisherman's Table", 'مائدة الصيّاد', "Fresh catch grilled the same day, straight from Mirfa's fishermen.", 'صيد طازج يُشوى في يومه مباشرة من صيادي المرفأ.'],
  ['camel-milk-cafe', 'food', 'ghayathi', 23.835, 52.805, 'producer', 'Camel Milk Café', 'مقهى حليب الإبل', 'Camel milk ice cream and lattes from a local herd.', 'آيس كريم ولاتيه بحليب الإبل من قطيع محلي.'],
  ['ruwais-spice-stall', 'food', 'ruwais', 24.112, 52.735, 'registered', 'Ruwais Spice Stall', 'بسطة بهارات الرويس', 'Hand-mixed baharat and dried lime for home cooking.', 'بهارات مخلوطة يدويًا ولومي مجفف للطبخ المنزلي.'],
  ['sila-sidr-honey', 'food', 'sila', 24.168, 51.752, 'producer', 'Sila Sidr Honey', 'عسل سدر السلع', 'Raw sidr honey collected from trees around Sila.', 'عسل سدر خام من أشجار المنطقة المحيطة بالسلع.'],

  // Crafts
  ['sadu-studio', 'crafts', 'liwa', 23.12, 53.76, 'producer', 'Sadu Weaving Studio', 'استوديو نسيج السدو', 'Bedouin sadu rugs and bags woven by local women artisans.', 'سجاد وحقائب سدو بدوية تنسجها حرفيات من المنطقة.'],
  ['palm-baskets', 'crafts', 'liwa', 23.142, 53.802, 'producer', 'Palm Leaf Baskets', 'سلال سعف النخيل', 'Woven palm-frond baskets, mats and fans.', 'سلال وحُصر ومراوح من سعف النخيل منسوجة يدويًا.'],
  ['khanjar-silver', 'crafts', 'madinat-zayed', 23.649, 53.699, 'verified', 'Khanjar & Silver Workshop', 'ورشة الخنجر والفضة', 'Traditional silver jewellery and ceremonial daggers, made to order.', 'مجوهرات فضية وخناجر تقليدية تُصنع حسب الطلب.'],
  ['oud-house', 'crafts', 'madinat-zayed', 23.663, 53.711, 'verified', 'Al Dhafra Oud House', 'دار عود الظفرة', 'Oud, bakhoor and perfume oils blended in small batches.', 'عود وبخور وزيوت عطرية تُمزج بكميات صغيرة.'],
  ['desert-pottery', 'crafts', 'ghayathi', 23.829, 52.811, 'registered', 'Desert Clay Pottery', 'فخار طين الصحراء', 'Hand-thrown pots and incense burners.', 'أواني ومباخر مشكّلة يدويًا من الطين.'],
  ['camel-leather', 'crafts', 'ghayathi', 23.841, 52.796, 'registered', 'Camel Leather Goods', 'مصنوعات جلد الإبل', 'Belts, saddles and wallets stitched by hand.', 'أحزمة وسروج ومحافظ مخيطة يدويًا.'],
  ['dhow-models', 'crafts', 'delma', 24.505, 52.335, 'registered', 'Dhow Model Maker', 'صانع نماذج الداو', 'Miniature wooden dhows built by a third-generation boat builder.', 'نماذج مصغّرة من الداو الخشبي يصنعها نجّار سفن من الجيل الثالث.'],
  ['talli-embroidery', 'crafts', 'jebel-dhanna', 24.188, 52.607, 'registered', 'Talli Embroidery Corner', 'ركن تطريز التلي', 'Gold-thread talli braid made by local women.', 'تلي بخيوط ذهبية تصنعه نساء من المنطقة.'],

  // Heritage
  ['liwa-watchtower', 'heritage', 'liwa', 23.121, 53.771, '', 'Old Liwa Watchtower', 'برج مراقبة ليوا القديم', 'A restored watchtower that once guarded the oasis villages.', 'برج مراقبة مرمَّم كان يحرس قرى الواحة.'],
  ['date-farm-heritage', 'heritage', 'liwa', 23.163, 53.781, '', 'Date Palm Heritage Farm', 'مزرعة تراث النخيل', 'Watch a farmer climb a palm and hear how the rutab harvest works.', 'شاهد مزارعًا يصعد النخلة واسمع منه كيف يُجنى الرطب.'],
  ['old-souq', 'heritage', 'madinat-zayed', 23.652, 53.702, '', 'Madinat Zayed Old Souq', 'سوق مدينة زايد القديم', 'Traditional market lanes with spice, textile and gift stalls.', 'أزقة سوق تقليدي فيها بسطات توابل وأقمشة وهدايا.'],
  ['falconry-centre', 'heritage', 'ghayathi', 23.831, 52.8, '', 'Falconry Heritage Centre', 'مركز تراث الصقارة', 'Hold a falcon on the glove and hear how falconers train them.', 'احمل الصقر على الدّس واسمع كيف يدرّبه الصقّارون.'],
  ['mirfa-harbour', 'heritage', 'mirfa', 24.109, 53.46, '', 'Mirfa Fishing Harbour', 'ميناء الصيد في المرفأ', 'A working harbour where traditional boats unload at dawn.', 'ميناء عامل ترسو فيه قوارب الصيد التقليدية عند الفجر.'],
  ['delma-pearl-house', 'heritage', 'delma', 24.511, 52.33, '', 'Pearl Diving Heritage House', 'بيت تراث الغوص على اللؤلؤ', "Stories and tools from the island's pearl-diving past.", 'حكايات وأدوات من ماضي الغوص على اللؤلؤ في الجزيرة.'],
  ['sila-fort', 'heritage', 'sila', 24.171, 51.748, '', 'Sila Coastal Fort', 'حصن السلع الساحلي', 'A mud-brick fort overlooking the western coast.', 'حصن من الطين يطل على الساحل الغربي.'],

  // Nature
  ['moreeb-dune', 'nature', 'liwa', 22.9, 54.05, '', 'Moreeb Dune Viewpoint', 'إطلالة تل مرعب', 'One of the tallest dunes in the region, best at sunrise and sunset.', 'من أعلى الكثبان في المنطقة، وأجمل وقتًا عند الشروق والغروب.'],
  ['liwa-dunes', 'nature', 'liwa', 23.1, 53.65, '', 'Liwa Oasis Dunes', 'كثبان واحة ليوا', 'Tall orange dunes around the palm villages of the oasis.', 'كثبان عالية تحيط بقرى النخيل في الواحة.'],
  ['stargazing-spot', 'nature', 'madinat-zayed', 23.7, 53.6, '', 'Stargazing Spot', 'نقطة مراقبة النجوم', 'A dark-sky spot far from city lights.', 'موقع سماؤه مظلمة بعيدًا عن أضواء المدن.'],
  ['mirfa-beach', 'nature', 'mirfa', 24.12, 53.43, '', 'Mirfa Beach Walk', 'ممشى شاطئ المرفأ', 'A long, calm shoreline, good for a walk after sunset.', 'ساحل طويل وهادئ، مناسب للمشي بعد المغرب.'],
  ['ruwais-birds', 'nature', 'ruwais', 24.1, 52.72, '', 'Bird Watching Point', 'نقطة مراقبة الطيور', 'Spot flamingos and herons along the coast in winter.', 'شاهد الفلامنغو والمالك الحزين على الساحل في الشتاء.'],
  ['jebel-dhanna-beach', 'nature', 'jebel-dhanna', 24.19, 52.6, '', 'Jebel Dhanna Beach', 'شاطئ جبل ظنة', 'A quiet sandy beach with clear water and rocky cliffs.', 'شاطئ رملي هادئ بمياه صافية وصخور مرتفعة.'],
  ['delma-mangroves', 'nature', 'delma', 24.49, 52.32, '', 'Delma Mangrove Shore', 'شاطئ القرم في دلما', 'A shallow lagoon with mangroves and wading birds.', 'بحيرة ضحلة فيها أشجار القرم وطيور مائية.'],

  // Stay
  ['liwa-desert-camp', 'stay', 'liwa', 23.11, 53.72, 'verified', 'Liwa Desert Camp', 'مخيم ليوا الصحراوي', 'Tent stays with fireside dinners and dune views.', 'إقامة في خيام مع عشاء بجانب النار وإطلالة على الكثبان.'],
  ['palm-farm-stay', 'stay', 'liwa', 23.17, 53.8, 'registered', 'Palm Farm Stay', 'إقامة في مزرعة النخيل', 'A few rooms on a working date farm.', 'غرف قليلة داخل مزرعة تمور عاملة.'],
  ['majlis-lodge', 'stay', 'ghayathi', 23.827, 52.82, 'verified', 'Ghayathi Majlis Lodge', 'نزل مجلس غياثي', 'Majlis-style rooms with a home-cooked breakfast.', 'غرف بطابع المجلس التقليدي مع فطور منزلي.'],
  ['mirfa-chalets', 'stay', 'mirfa', 24.1, 53.44, 'registered', 'Mirfa Seaside Chalets', 'شاليهات المرفأ البحرية', 'Simple family chalets a short walk from the beach.', 'شاليهات عائلية بسيطة على بعد خطوات من الشاطئ.'],
  ['cliffside-guesthouse', 'stay', 'jebel-dhanna', 24.184, 52.604, 'registered', 'Cliffside Guest House', 'بيت ضيافة المنحدر', 'Guest rooms with sea views above the beach.', 'غرف ضيافة بإطلالة بحرية فوق الشاطئ.'],
  ['delma-homestay', 'stay', 'delma', 24.5, 52.34, 'registered', 'Delma Island Homestay', 'إقامة منزلية في جزيرة دلما', 'Stay with a family on Delma and eat what they cook.', 'أقم عند عائلة في دلما وكُل من طبخهم.'],

  // Events (sample dates)
  ['date-market', 'events', 'liwa', 23.13, 53.78, '', 'Weekend Date Market', 'سوق التمور الأسبوعي', 'Local growers sell fresh dates and preserves.', 'مزارعون محليون يبيعون التمور الطازجة والمربيات.', '2026-12-12'],
  ['heritage-night', 'events', 'madinat-zayed', 23.655, 53.71, '', 'Heritage Night', 'ليلة التراث', 'Old stories, Nabati poetry and an ayyala performance.', 'سوالف الأوّلين وشعر نبطي وعرض عيّالة.', '2026-12-19'],
  ['camel-parade', 'events', 'madinat-zayed', 23.641, 53.72, '', 'Camel Parade Day', 'يوم موكب الإبل', 'A parade, photo stops and camel-milk tasting.', 'موكب وفرص للتصوير وتذوّق حليب الإبل.', '2026-12-26'],
  ['dune-photo-walk', 'events', 'liwa', 23.095, 53.7, '', 'Sunrise Dune Photo Walk', 'جولة تصوير الكثبان عند الشروق', 'A guided walk for photographers that starts before sunrise.', 'جولة بمرشد للمصوّرين تبدأ قبل الشروق.', '2027-01-02'],
  ['craft-fair', 'events', 'ghayathi', 23.834, 52.806, '', 'Craft Makers Fair', 'معرض الحرفيين', 'Meet weavers, potters and silversmiths in one place.', 'التقِ بالنساجين والخزّافين وصاغة الفضة في مكان واحد.', '2027-01-09'],
  ['coastal-food-evening', 'events', 'mirfa', 24.107, 53.452, '', 'Coastal Food Evening', 'أمسية مأكولات ساحلية', 'Seafood stalls and live cooking on the shore.', 'بسطات مأكولات بحرية وطبخ حي على الشاطئ.', '2027-01-16'],
]

// Real photos of public places, from Wikimedia Commons under Creative Commons licences. Each one is credited
// in the app with its author, licence and a link to its Commons page. Loaded from Wikimedia's servers at a
// fixed width (960 px, or 500 px on cards), so they add nothing to the app's download.
// To add one: find a photo on commons.wikimedia.org, check its licence (CC BY, CC BY-SA or public domain),
// and add the file name and credit here.
// `folder` is the file's folder on Commons ("c/cd"), from the first characters of the MD5 of its name.
const photo = (file: string, folder: string, author: string, license: string, caption?: { en: string; ar: string }): PlacePhoto => {
  const name = encodeURIComponent(file.replace(/ /g, '_'))
  return {
    src: `https://upload.wikimedia.org/wikipedia/commons/thumb/${folder}/${name}/960px-${name}`,
    author,
    license,
    caption,
    source: `https://commons.wikimedia.org/wiki/File:${name}`,
  }
}

const PHOTOS: Record<string, PlacePhoto> = {
  'moreeb-dune': photo('Dunes_at_Tal_Moreb_(4185684030).jpg', 'c/cd', 'Peter Dowley', 'CC BY 2.0', { en: 'Dunes near Tal Moreeb', ar: 'كثبان قرب تل مرعب' }),
  'liwa-dunes': photo('Liwa_Desert_Dune.jpg', '6/6f', 'JSPhotography2016', 'CC BY-SA 4.0'),
  'liwa-watchtower': photo('Liwa_Fort.jpg', '3/36', 'Riaksharma', 'CC BY-SA 4.0', { en: 'A restored fort in Liwa Oasis', ar: 'حصن مرمَّم في واحة ليوا' }),
}

/** The smaller copy of a Commons photo, for cards. */
export const cardPhoto = (p: PlacePhoto) => p.src.replace('/960px-', '/500px-')

const order = CATEGORIES.map((c) => c.id)
const seen: Record<string, number> = {}

// Round-robin across categories so the default list is varied instead of eight foods in a row.
export const PLACES: Place[] = ROWS.map(([id, category, area, lat, lng, tier, en, ar, enText, arText, date]) => ({
  id,
  category,
  area,
  lat,
  lng,
  tier: tier || undefined,
  date,
  name: { en, ar },
  text: { en: enText, ar: arText },
  photo: PHOTOS[id],
}))
  .map((p) => ({ p, rank: (seen[p.category] = (seen[p.category] ?? -1) + 1) }))
  .sort((a, b) => a.rank - b.rank || order.indexOf(a.p.category) - order.indexOf(b.p.category))
  .map(({ p }) => p)

export const PLACE_BY_ID = new Map(PLACES.map((p) => [p.id, p]))

// Rough centre of each area, used to place a vendor in an area from its map pin.
export const AREA_CENTERS = Object.fromEntries(
  AREAS.map((id) => {
    const pts = PLACES.filter((p) => p.area === id)
    return [id, [pts.reduce((s, p) => s + p.lat, 0) / pts.length, pts.reduce((s, p) => s + p.lng, 0) / pts.length]]
  }),
) as Record<AreaId, [number, number]>
