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
  /** First day of an event (YYYY-MM-DD, UAE time). */
  date?: string
  /** Last day of an event that runs over several days. */
  endDate?: string
  whatsapp?: string
  name: Text
  text: Text
  /** Small cover photo for cards. Vendors' full photos load from Firestore when the place is opened. */
  thumb?: string
  /** A licensed photo of a public place, with its credit. */
  photo?: PlacePhoto
  /** Where the facts about a public place or event come from. */
  source?: string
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

// Real public places and events in Al Dhafra, checked against the source linked on each one (December 2026).
// Coordinates come from OpenStreetMap or the photo's GPS tag. Local shops (food and crafts) are not listed here:
// they come from Firestore once an admin has verified them, so nothing in this list is a made-up business.
type Row = {
  id: string
  category: CategoryId
  area: AreaId
  lat: number
  lng: number
  name: Text
  text: Text
  source: string
  date?: string
  endDate?: string
}

const VISIT_AD = 'https://visitabudhabi.ae/en'
const LIWA_2027 = 'https://www.mediaoffice.abudhabi/en/arts-culture/under-the-patronage-of-hamdan-bin-zayed-liwa-international-festival-2027-liwa-2027-to-take-place-in-al-dhafra-region/'
const DHAFRA_FESTIVAL = 'https://www.mediaoffice.abudhabi/en/arts-culture/under-patronage-of-uae-president-20th-al-dhafra-festival-to-begin-october-27/'
const LIWA_FORTS = 'https://castles.nl/qutuf-fort'

const ROWS: Row[] = [
  // Heritage
  {
    id: 'mezairaa-fort', category: 'heritage', area: 'liwa', lat: 23.1389, lng: 53.7805,
    name: { en: 'Mezairaa Fort', ar: 'حصن مزيرعة' },
    text: {
      en: 'A restored mud-brick fort in Mezairaa, the main town of Liwa Oasis. Liwa\'s forts were built in the 19th and early 20th centuries to guard wells and palm groves.',
      ar: 'حصن طيني مرمَّم في مزيرعة، البلدة الرئيسية في واحة ليوا. بُنيت حصون ليوا في القرن التاسع عشر وأوائل القرن العشرين لحماية الآبار وبساتين النخيل.',
    },
    source: LIWA_FORTS,
  },
  {
    id: 'dhafeer-fort', category: 'heritage', area: 'liwa', lat: 23.1268, lng: 53.7544,
    name: { en: 'Dhafeer Fort', ar: 'حصن ظفير' },
    text: {
      en: 'A small restored fort just west of Mezairaa, off the E90. Entry is free, and steps lead up to a terrace looking over the palms and dunes.',
      ar: 'حصن صغير مرمَّم غرب مزيرعة بجانب طريق E90. الدخول مجاني، ودرج يصعد إلى سطح يطل على النخيل والكثبان.',
    },
    source: 'https://www.propertyfinder.ae/blog/dhafeer-fort/',
  },
  {
    id: 'yabbana-fort', category: 'heritage', area: 'liwa', lat: 23.0627, lng: 54.0716,
    name: { en: 'Al Jabbana (Yabbana) Fort', ar: 'حصن الجبانة (يبانة)' },
    text: {
      en: 'The easternmost of the restored forts along the Liwa crescent, with tall round towers at its corners.',
      ar: 'أقصى الحصون المرمَّمة شرقًا على امتداد هلال ليوا، بأبراج دائرية عالية في زواياه.',
    },
    source: LIWA_FORTS,
  },
  {
    id: 'delma-museum', category: 'heritage', area: 'delma', lat: 24.4822, lng: 52.3046,
    name: { en: 'Delma Museum', ar: 'متحف دلما' },
    text: {
      en: 'Bait Al Muraikhi, a pearl merchant\'s house from about 1900, with finds from 7,000 years on the island. Free entry. Saturday to Thursday 11 AM to 6 PM, Friday 2 to 6 PM. Ferry from Jebel Dhanna, about 90 minutes.',
      ar: 'بيت المريخي، منزل تاجر لؤلؤ من نحو عام 1900، فيه مكتشفات تمتد 7000 عام من تاريخ الجزيرة. الدخول مجاني. من السبت إلى الخميس 11 صباحًا حتى 6 مساءً، والجمعة من 2 حتى 6 مساءً. العبّارة من جبل الظنة نحو 90 دقيقة.',
    },
    source: `${VISIT_AD}/things-to-do/culture/museums-and-art/delma-museum`,
  },
  {
    id: 'sir-bani-yas-church', category: 'heritage', area: 'jebel-dhanna', lat: 24.3235, lng: 52.6368,
    name: { en: 'Sir Bani Yas Church and Monastery', ar: 'كنيسة ودير صير بني ياس' },
    text: {
      en: 'Remains of a church, monastery and courtyard houses from the 7th and 8th centuries, found in the early 1990s. The only known ancient Christian site in the UAE. Reached by boat from Jebel Dhanna.',
      ar: 'بقايا كنيسة ودير وبيوت بأفنية من القرنين السابع والثامن، اكتُشفت في أوائل التسعينيات. الموقع المسيحي القديم الوحيد المعروف في الإمارات. يُوصل إليه بالقارب من جبل الظنة.',
    },
    source: `${VISIT_AD}/things-to-do/culture/heritage/church-and-monastery-sir-bani-yas-island`,
  },

  // Nature
  {
    id: 'moreeb-dune', category: 'nature', area: 'liwa', lat: 22.9805, lng: 53.7866,
    name: { en: 'Moreeb Dune (Tal Moreeb)', ar: 'تل مرعب' },
    text: {
      en: 'One of the tallest dunes in the world, over 300 m high with a slope of about 50 degrees. A paved road runs to its base. Open all year, and best at sunrise and sunset.',
      ar: 'من أعلى الكثبان في العالم، يزيد ارتفاعه على 300 متر بميل نحو 50 درجة. طريق معبّد يصل إلى قاعدته. مفتوح طوال العام، وأجمل وقتًا عند الشروق والغروب.',
    },
    source: `${VISIT_AD}/things-to-do/nature-and-wildlife/natural-wonders/tel-moreeb`,
  },
  {
    id: 'liwa-oasis', category: 'nature', area: 'liwa', lat: 23.135, lng: 53.775,
    name: { en: 'Liwa Oasis', ar: 'واحة ليوا' },
    text: {
      en: 'A chain of small palm oases and date farms about 110 km long on the northern edge of the Empty Quarter.',
      ar: 'سلسلة من الواحات الصغيرة ومزارع النخيل تمتد نحو 110 كيلومترات على الطرف الشمالي للربع الخالي.',
    },
    source: LIWA_FORTS,
  },
  {
    id: 'sir-bani-yas', category: 'nature', area: 'jebel-dhanna', lat: 24.3121, lng: 52.5773,
    name: { en: 'Sir Bani Yas Island', ar: 'جزيرة صير بني ياس' },
    text: {
      en: 'An 87 km² island nature reserve with Arabian oryx, gazelles and giraffes, and 42 historical sites. Reached by boat from the Jebel Dhanna jetty, or by seaplane.',
      ar: 'جزيرة محمية طبيعية مساحتها 87 كم² فيها المها العربي والغزلان والزرافات و42 موقعًا تاريخيًا. يُوصل إليها بالقارب من رصيف جبل الظنة أو بالطائرة المائية.',
    },
    source: `${VISIT_AD}/plan-your-trip/article-hub/guide-to-sir-bani-yas-island`,
  },
  {
    id: 'mirfa-beach', category: 'nature', area: 'mirfa', lat: 24.1013, lng: 53.4839,
    name: { en: 'Mirfa Beach', ar: 'شاطئ المرفأ' },
    text: {
      en: 'The only developed public beach in Al Dhafra, almost never crowded. Free entry. Best from January to March.',
      ar: 'الشاطئ العام المجهّز الوحيد في الظفرة، ونادرًا ما يزدحم. الدخول مجاني. أجمل وقت له من يناير إلى مارس.',
    },
    source: `${VISIT_AD}/where-to-go/beaches/mirfa-beach`,
  },
  {
    id: 'dalma-island', category: 'nature', area: 'delma', lat: 24.4862, lng: 52.308,
    name: { en: 'Dalma Island', ar: 'جزيرة دلما' },
    text: {
      en: 'An old pearling island with a public beach, reached by the Abu Dhabi Maritime ferry from Jebel Dhanna. Adults AED 20, children under 12 free, cars AED 100 more.',
      ar: 'جزيرة لؤلؤ قديمة فيها شاطئ عام، يُوصل إليها بعبّارة أبوظبي البحرية من جبل الظنة. الكبار 20 درهمًا، والأطفال دون 12 مجانًا، والسيارة 100 درهم إضافية.',
    },
    source: `${VISIT_AD}/things-to-do/culture/museums-and-art/delma-museum`,
  },
  {
    id: 'sila-waterfront', category: 'nature', area: 'sila', lat: 24.1243, lng: 51.7534,
    name: { en: 'Al Sila Waterfront', ar: 'واجهة السلع البحرية' },
    text: {
      en: 'The seafront of Al Sila, the westernmost town in the UAE, where the Al Sila Marine Festival holds its rowing races and traditional souq each winter.',
      ar: 'الواجهة البحرية للسلع، أقصى مدن الإمارات غربًا، حيث يقام مهرجان السلع البحري بسباقات التجديف والسوق الشعبي كل شتاء.',
    },
    source: 'https://www.mediaoffice.abudhabi/en/arts-culture/under-the-patronage-of-hamdan-bin-zayed-6th-al-sila-marine-festival-to-take-place-in-al-dhafra-region/',
  },

  // Stay
  {
    id: 'qasr-al-sarab', category: 'stay', area: 'liwa', lat: 22.9003, lng: 54.3363,
    name: { en: 'Qasr Al Sarab Desert Resort by Anantara', ar: 'منتجع قصر السراب الصحراوي من أنانتارا' },
    text: {
      en: 'A luxury resort among the dunes of the Empty Quarter, with pool villas, a spa and several restaurants.',
      ar: 'منتجع فاخر بين كثبان الربع الخالي، فيه فلل بمسابح ومنتجع صحي وعدة مطاعم.',
    },
    source: `${VISIT_AD}/plan-your-trip/where-to-stay/qasr-al-sarab-desert-resort-by-anantara`,
  },
  {
    id: 'aldhafra-resort', category: 'stay', area: 'madinat-zayed', lat: 23.5338, lng: 53.8009,
    name: { en: 'Aldhafra Resort (formerly Tilal Liwa)', ar: 'منتجع الظفرة (تلال ليوا سابقًا)' },
    text: {
      en: 'A desert hotel in traditional Arabic style outside Madinat Zayed, now part of IHG\'s Vignette Collection.',
      ar: 'فندق صحراوي بطراز عربي تقليدي خارج مدينة زايد، أصبح ضمن مجموعة فينييت التابعة لـ IHG.',
    },
    source: 'https://www.ihg.com/vignettecollection/hotels/gb/en/abu-dhabi/auhtl/hoteldetail',
  },
  {
    id: 'western-hotel-ghayathi', category: 'stay', area: 'ghayathi', lat: 23.8571, lng: 52.8118,
    name: { en: 'Western Hotel Ghayathi', ar: 'فندق الغربية غياثي' },
    text: {
      en: 'A town hotel in Ghayathi from the Western Hotels group, a base for the west of the region.',
      ar: 'فندق في بلدة غياثي من مجموعة فنادق الغربية، قاعدة مناسبة لزيارة غرب المنطقة.',
    },
    source: 'https://thewesternhotels.com/',
  },
  {
    id: 'mirfa-hotel', category: 'stay', area: 'mirfa', lat: 24.1023, lng: 53.4788,
    name: { en: 'Mirfa Hotel', ar: 'فندق المرفأ' },
    text: {
      en: 'A beachfront hotel in Al Mirfa, next to the public beach.',
      ar: 'فندق على الشاطئ في المرفأ، بجانب الشاطئ العام.',
    },
    source: `${VISIT_AD}/plan-your-trip/where-to-stay/mirfa-hotel`,
  },
  {
    id: 'danat-jebel-dhanna', category: 'stay', area: 'jebel-dhanna', lat: 24.1647, lng: 52.6422,
    name: { en: 'Danat Jebel Dhanna Resort', ar: 'منتجع دانات جبل الظنة' },
    text: {
      en: 'A beach resort at Jebel Dhanna, near the jetty for boats to Sir Bani Yas and Dalma.',
      ar: 'منتجع شاطئي في جبل الظنة، قرب الرصيف الذي تنطلق منه القوارب إلى صير بني ياس ودلما.',
    },
    source: 'https://www.danathotels.com/ruwais/danatjebeldhannaresort',
  },
  {
    id: 'anantara-desert-islands', category: 'stay', area: 'jebel-dhanna', lat: 24.3659, lng: 52.5946,
    name: { en: 'Desert Islands Resort by Anantara', ar: 'منتجع جزر الصحراء من أنانتارا' },
    text: {
      en: 'One of three Anantara resorts on Sir Bani Yas Island, inside the wildlife reserve.',
      ar: 'أحد ثلاثة منتجعات أنانتارا في جزيرة صير بني ياس، داخل المحمية الطبيعية.',
    },
    source: `${VISIT_AD}/plan-your-trip/article-hub/guide-to-sir-bani-yas-island`,
  },

  // Events this season. Ones that have ended are hidden (see `upcoming` below).
  {
    id: 'liwa-festival-2027', category: 'events', area: 'liwa', lat: 22.98, lng: 53.787, date: '2026-12-11', endDate: '2027-01-02',
    name: { en: 'Liwa International Festival 2027', ar: 'مهرجان ليوا الدولي 2027' },
    text: {
      en: 'Three weeks of desert motorsport, falcon and pigeon races, heritage areas and concerts at Tal Moreeb. General entry is free.',
      ar: 'ثلاثة أسابيع من رياضات المحركات الصحراوية وسباقات الصقور والحمام ومناطق التراث والحفلات عند تل مرعب. الدخول العام مجاني.',
    },
    source: LIWA_2027,
  },
  {
    id: 'liwa-village-2027', category: 'events', area: 'liwa', lat: 22.975, lng: 53.785, date: '2026-12-11', endDate: '2027-01-02',
    name: { en: 'Liwa Village', ar: 'قرية ليوا' },
    text: {
      en: 'The festival\'s village at the foot of the dune: a Ferris wheel, souk, zipline and bungee jump. Sunday to Thursday 4 PM to midnight, Friday and Saturday 4 PM to 2 AM.',
      ar: 'قرية المهرجان عند سفح التل: عجلة دوّارة وسوق وحبل انزلاق وقفز بالحبل. من الأحد إلى الخميس 4 عصرًا حتى منتصف الليل، والجمعة والسبت 4 عصرًا حتى 2 فجرًا.',
    },
    source: 'https://liwavillage.ae/en/',
  },
  {
    id: 'liwa-falcon-race', category: 'events', area: 'liwa', lat: 22.98, lng: 53.787, date: '2026-12-14', endDate: '2026-12-16',
    name: { en: 'Liwa Falcon Race', ar: 'سباق ليوا للصقور' },
    text: { en: 'Falcon races at the Liwa International Festival.', ar: 'سباقات الصقور ضمن مهرجان ليوا الدولي.' },
    source: LIWA_2027,
  },
  {
    id: 'dhafra-festival-finale', category: 'events', area: 'madinat-zayed', lat: 23.6553, lng: 53.7044, date: '2026-12-12', endDate: '2026-12-19',
    name: { en: 'Al Dhafra Festival: final cash rounds', ar: 'مهرجان الظفرة: أشواط الختامي النقدية' },
    text: {
      en: '66 rounds of the camel beauty contest (mazayna), with heritage contests at the Al Dhafra Traditional Market. The organisers haven\'t named this edition\'s venue; last season\'s final stage was in Madinat Zayed.',
      ar: '66 شوطًا في مزاينة الإبل، مع مسابقات تراثية في سوق الظفرة الشعبي. لم يحدد المنظمون مكان هذه النسخة، وأقيمت المرحلة الختامية في الموسم الماضي في مدينة زايد.',
    },
    source: DHAFRA_FESTIVAL,
  },
  {
    id: 'liwa-nitro-circus', category: 'events', area: 'liwa', lat: 22.98, lng: 53.787, date: '2026-12-19', endDate: '2026-12-20',
    name: { en: 'Nitro Circus at Liwa', ar: 'نيترو سيركس في ليوا' },
    text: { en: 'Freestyle motocross and stunt shows at the Liwa International Festival.', ar: 'عروض دراجات حرة وحركات استعراضية ضمن مهرجان ليوا الدولي.' },
    source: LIWA_2027,
  },
  {
    id: 'liwa-pigeon-race', category: 'events', area: 'liwa', lat: 22.98, lng: 53.787, date: '2026-12-22', endDate: '2026-12-23',
    name: { en: 'Traditional Pigeon Race', ar: 'سباق الحمام التقليدي' },
    text: { en: 'A traditional pigeon race at the Liwa International Festival.', ar: 'سباق حمام تقليدي ضمن مهرجان ليوا الدولي.' },
    source: LIWA_2027,
  },
  {
    id: 'liwa-community-run', category: 'events', area: 'liwa', lat: 22.98, lng: 53.787, date: '2026-12-23',
    name: { en: 'Liwa Festival Community Run', ar: 'الجري المجتمعي لمهرجان ليوا' },
    text: { en: 'A community run open to the public at the Liwa International Festival.', ar: 'سباق جري مجتمعي مفتوح للجمهور ضمن مهرجان ليوا الدولي.' },
    source: LIWA_2027,
  },
  {
    id: 'moreeb-car-championship', category: 'events', area: 'liwa', lat: 22.9805, lng: 53.7866, date: '2026-12-30', endDate: '2027-01-02',
    name: { en: 'Tal Moreeb Car Championship finale', ar: 'ختام بطولة تل مرعب للسيارات' },
    text: { en: 'The festival closes with cars racing up the face of Moreeb Dune.', ar: 'يُختتم المهرجان بسباق السيارات صعودًا على واجهة تل مرعب.' },
    source: LIWA_2027,
  },
  {
    id: 'liwa-new-year-concert', category: 'events', area: 'liwa', lat: 22.975, lng: 53.785, date: '2026-12-31',
    name: { en: 'New Year\'s Eve concert at Liwa Village', ar: 'حفل ليلة رأس السنة في قرية ليوا' },
    text: { en: 'A New Year\'s Eve concert at Liwa Village, at the foot of Moreeb Dune.', ar: 'حفل ليلة رأس السنة في قرية ليوا عند سفح تل مرعب.' },
    source: 'https://liwavillage.ae/en/',
  },
  {
    id: 'dhafra-festival-romooz', category: 'events', area: 'madinat-zayed', lat: 23.6553, lng: 53.7044, date: '2027-01-03', endDate: '2027-01-12',
    name: { en: 'Al Dhafra Festival: Elite Rounds (Al Romooz)', ar: 'مهرجان الظفرة: أشواط الرموز' },
    text: {
      en: 'The closing stage of the 20th Al Dhafra Festival: 65 camel beauty rounds. The organisers haven\'t named the venue yet.',
      ar: 'المرحلة الختامية للنسخة العشرين من مهرجان الظفرة: 65 شوطًا لمزاينة الإبل. لم يحدد المنظمون المكان بعد.',
    },
    source: DHAFRA_FESTIVAL,
  },
]

// Photos from Wikimedia Commons under Creative Commons licences or public domain. Each one is credited in the app
// with its author, licence and a link to its Commons page. Loaded from Wikimedia's servers at a fixed width
// (960 px, or 500 px on cards) and lazily, so they add nothing to the app's download.
// To add one: find a photo on commons.wikimedia.org, check its licence (CC BY, CC BY-SA, CC0 or public domain),
// and add the file name and credit here.
// `folder` is the file's folder on Commons ("c/cd"), from the first characters of the MD5 of its name with spaces as underscores.
const photo = (file: string, folder: string, author: string, license: string, caption?: Text): PlacePhoto => {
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
  'mezairaa-fort': photo("Mezair'ah Fort.jpg", '6/6e', 'Mohammed AlHameli', 'CC BY-SA 4.0'),
  'dhafeer-fort': photo('Dhafeer Fort, Liwa 03.jpg', 'd/dd', 'Nasser Ali Alkhlaifi', 'CC BY-SA 4.0'),
  'yabbana-fort': photo('Yabbana, Liwa Fort, Abu Dhabi.jpg', '1/11', 'Sathiyaraj', 'CC BY-SA 4.0'),
  'delma-museum': photo('Delma museum building.jpg', 'e/ec', 'GratiusDante', 'CC BY-SA 4.0'),
  'moreeb-dune': photo('Moreeb001.jpg', '5/57', 'Nepenthes', 'CC BY-SA 3.0'),
  'liwa-oasis': photo('Liwa Oasis palm trees with the desert view.jpg', 'd/de', 'Josephyousry', 'CC BY-SA 4.0'),
  'sir-bani-yas': photo('Giraffe sir bani yas.jpg', '5/5f', 'GopikaSarath', 'CC BY-SA 4.0'),
  'mirfa-beach': photo('Al Marfa Beach Adnoc pump 1 - panoramio.jpg', 'a/a5', 'Rizwan Ullah Wazir', 'CC BY 3.0', { en: 'The seafront at Al Mirfa', ar: 'الواجهة البحرية في المرفأ' }),
  'dalma-island': photo('Dalma sunrise.jpg', '8/83', 'Salehdk999', 'CC BY-SA 4.0', { en: 'Sunrise on Dalma', ar: 'شروق الشمس في دلما' }),
  'qasr-al-sarab': photo('Qasr al sarab.jpg', '0/0b', 'Darthjipsu', 'CC BY-SA 4.0'),
  'liwa-festival-2027': photo('Liwa International Festival.jpg', '9/92', 'DMPenAd', 'CC BY-SA 4.0', { en: 'Camel race at Moreeb Dune, Liwa festival 2022', ar: 'سباق الهجن عند تل مرعب، مهرجان ليوا 2022' }),
  'moreeb-car-championship': photo('Liwa Sports Club Car Sand Race in Liwa International Festival 2022.jpg', '0/0c', 'DMPenAd', 'CC BY-SA 4.0', { en: 'Sand race at the Liwa festival, 2022', ar: 'سباق الرمال في مهرجان ليوا 2022' }),
}

/** The smaller copy of a Commons photo, for cards. */
export const cardPhoto = (p: PlacePhoto) => p.src.replace('/960px-', '/500px-')

/** Today's date in the UAE (UTC+4, no daylight saving), as YYYY-MM-DD. */
export const uaeToday = () => new Date(Date.now() + 4 * 3600_000).toISOString().slice(0, 10)

/** Whether an event is today or later, counting every day of a multi-day event. Places without a date always count. */
export const isCurrent = (p: Pick<Place, 'date' | 'endDate'>, today = uaeToday()) => !p.date || (p.endDate ?? p.date) >= today

const order = CATEGORIES.map((c) => c.id)
const seen: Record<string, number> = {}

// Round-robin across categories so the default list is varied instead of six forts in a row.
// Events that have already ended are left out when the app loads.
export const PLACES: Place[] = ROWS.filter((r) => isCurrent(r))
  .sort((a, b) => (a.date && b.date ? a.date.localeCompare(b.date) : 0))
  .map((r): Place => ({ ...r, photo: PHOTOS[r.id] }))
  .map((p) => ({ p, rank: (seen[p.category] = (seen[p.category] ?? -1) + 1) }))
  .sort((a, b) => a.rank - b.rank || order.indexOf(a.p.category) - order.indexOf(b.p.category))
  .map(({ p }) => p)

export const PLACE_BY_ID = new Map(PLACES.map((p) => [p.id, p]))

// Centre of each area's main town (OpenStreetMap), used to place a vendor in an area from its map pin.
export const AREA_CENTERS: Record<AreaId, [number, number]> = {
  liwa: [23.135, 53.775],
  'madinat-zayed': [23.655, 53.705],
  ghayathi: [23.84, 52.805],
  mirfa: [24.1, 53.48],
  ruwais: [24.11, 52.73],
  'jebel-dhanna': [24.18, 52.62],
  delma: [24.485, 52.305],
  sila: [24.12, 51.76],
}
