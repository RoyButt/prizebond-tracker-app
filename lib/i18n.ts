import { compactRupees, rupees } from '@/constants/theme';
import { Lang, useSettings } from '@/lib/settings';

const plural = (n: number, one: string, many: string) => `${n.toLocaleString()} ${n === 1 ? one : many}`;
const pct = (rate: number) => Math.round(rate * 100);

const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
  'September', 'October', 'November', 'December'];
const EN_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const UR_MONTHS = ['جنوری', 'فروری', 'مارچ', 'اپریل', 'مئی', 'جون', 'جولائی', 'اگست', 'ستمبر', 'اکتوبر',
  'نومبر', 'دسمبر'];
const UR_DAYS = ['اتوار', 'پیر', 'منگل', 'بدھ', 'جمعرات', 'جمعہ', 'ہفتہ'];
const UR_CITIES: Record<string, string> = {
  Lahore: 'لاہور', Karachi: 'کراچی', Islamabad: 'اسلام آباد', Rawalpindi: 'راولپنڈی', Peshawar: 'پشاور',
  Quetta: 'کوئٹہ', Multan: 'ملتان', Faisalabad: 'فیصل آباد', Hyderabad: 'حیدرآباد',
  Muzaffarabad: 'مظفرآباد', Sialkot: 'سیالکوٹ',
};

const parts = (iso: string) => {
  const d = new Date(iso.length === 7 ? `${iso}-01T00:00:00` : `${iso}T00:00:00`);
  return { day: d.getDate(), month: d.getMonth(), year: d.getFullYear(), weekday: d.getDay() };
};

type ClaimStep = { title: string; body: string };

const en = {
  dir: 'ltr' as 'ltr' | 'rtl',
  appTitle: 'Prizebond-Tracker',
  country: 'PAKISTAN',

  // Dates, places, money
  date: (iso: string) => { const p = parts(iso); return `${p.day} ${EN_MONTHS[p.month].slice(0, 3)} ${p.year}`; },
  monthYear: (iso: string) => { const p = parts(iso); return `${EN_MONTHS[p.month].slice(0, 3)} ${p.year}`; },
  monthTitle: (yyyyMm: string) => { const p = parts(yyyyMm); return `${EN_MONTHS[p.month]} ${p.year}`; },
  weekday: (iso: string) => EN_DAYS[parts(iso).weekday],
  weekdayShort: (iso: string) => EN_DAYS[parts(iso).weekday].slice(0, 3).toUpperCase(),
  city: (name: string) => name,
  compact: (n: number) => compactRupees(n),
  prizeName: (p: number) => ['', '1st Prize', '2nd Prize', '3rd Prize'][p],
  drawN: (n: number) => `Draw #${n}`,

  // Tabs and headers
  tabCheck: 'Check', tabDraws: 'Draws', tabMyBonds: 'My Bonds', tabLever: 'Lucky Lever', tabSchedule: 'Schedule',
  hDraws: 'Draw Results', hMyBonds: 'My Bonds & Packets', hLever: 'Lucky Lever', hSchedule: 'Draw Schedule',
  hSettings: 'Settings & About', hClaim: 'How to Claim', hScan: 'Scan Bonds', hDraw: 'Draw', scanShort: 'Scan',

  // Shared
  all: 'All', any: 'Any', allYears: 'All years', denomination: 'Denomination', year: 'Year',
  loading: 'Loading…', newPrize: 'NEW PRIZE', newPrizes: (n: number) => `${n} NEW PRIZES`, newTag: 'NEW',
  howToClaim: 'How to claim',
  receive: (net: number, rate: number) => `You receive ≈ ${rupees(net)} after ${pct(rate)}% tax`,
  winMeta: (value: number, drawNo: number, date: string, city: string) =>
    `${rupees(value)} bond · Draw #${drawNo} · ${date} · ${city}`,
  drawnOn: (date: string) => `Drawn ${date}`,

  // Check tab
  tagline: 'Prize bond results, checked in seconds',
  statDraws: 'Draws', statNumbers: 'Numbers', statUpTo: 'Results up to',
  includesUpTo: (date: string) => `✓ Includes draws up to ${date}`,
  updatedOn: (date: string) => `Updated ${date}`,
  checkYourBonds: 'Check your bonds', bondNumber: 'BOND NUMBER OR PACKET',
  lookupHint: '6 digits = one bond · 5 digits = 10 bonds (54010 → 540101–540110) · 4 digits = packet of 100 (5401 → 540101–540200) · 1–3 digits = all numbers starting with them (12 → 120000–129999)',
  resultsStarting: (prefix: string) => `Results for numbers starting with ${prefix}`,
  showingLatest: (shown: number, total: number) => `Showing the latest ${shown.toLocaleString()} of ${total.toLocaleString()}`,
  showMore: 'Show more',
  checkNumbers: 'Check numbers', checkSaved: 'Check my saved bonds', scanWithCamera: 'Scan with camera',
  errEnterNumber: 'Enter 1 to 6 digits.',
  prizeShort: (p: number) => ['', '1st', '2nd', '3rd'][p],
  colPrize: 'Prize', colNumber: 'Bond no.', colAmount: 'Prize money', colBond: 'Bond', colDraw: 'Draw',
  colDate: 'Date', colCity: 'City',
  addFirst: 'Add bonds or packets in the My Bonds tab first.',
  resultsFor: (a: string, b?: string) => (b && b !== a ? `Results for ${a} – ${b}` : `Results for ${a}`),
  resultsForSaved: (n: number) => `Results for ${plural(n, 'saved item', 'saved items')}`,
  winsCount: (n: number) => plural(n, 'win', 'wins'),
  noPrizes: 'No prizes found',
  noPrizesText: 'None of these numbers have won in the draws on record. Better luck next draw!',
  fromOwner: (name: string) => `From: ${name}`,

  // New prizes banner
  congrats: '🎉 Congratulations! Your bonds have won',
  prizeMoney: (amount: number) => `${rupees(amount)} in prize money`,
  afterTaxTotal: (net: number, rate: number) => `≈ ${rupees(net)} after ${pct(rate)}% tax`,
  bannerRow: (value: number, date: string, owner: string) => `${rupees(value)} bond · drawn ${date} · ${owner}`,
  moreInMyBonds: (n: number) => `+ ${n} more in My Bonds`,
  viewAll: 'View all', markSeen: 'Mark as seen',
  confirmOfficial: 'Always confirm a win with the official National Savings result before claiming.',

  // Draws tab, coverage, draw detail
  drawsCount: (n: number) => plural(n, 'draw', 'draws'),
  noDraws: 'No draws found', noDrawsText: 'Try a different denomination or year.',
  firstPrizeLabel: '1ST PRIZE',
  coverageTitle: (date: string) => `Draws included up to ${date}`,
  coverageSub: (n: number, since: string) => `${n} draws since ${since}`,
  dbUpdatedOn: (date: string) => `Database updated ${date}`,
  coverageRow: (drawNo: number, n: number, since: string) => `Draw #${drawNo} · ${n} stored since ${since}`,
  discontinued: 'Discontinued', latest: 'Latest',
  prizeBond: (value: number) => `${rupees(value)} Prize Bond`,
  numbersCount: (n: number) => plural(n, 'number', 'numbers'),

  // My Bonds
  addTitle: 'Add bonds or packets', modeSingle: 'Single / packet', modeBulk: 'Bulk add',
  nameOptional: 'NAME (OPTIONAL)', namePlaceholder: 'e.g. Rs 750 packet',
  from: 'FROM', toPacket: 'TO (PACKET END, OPTIONAL)', saveBtn: 'Save to My Bonds',
  errValid: 'Enter a valid bond number of up to 6 digits.',
  defaultBond: 'Bond', defaultPacket: 'Packet', defaultList: (n: number) => `Bond list (${n})`,
  bulkLabel: 'PASTE NUMBERS OR PACKET RANGES',
  bulkPlaceholder: '758760\n944801-944900\n123401 to 123500',
  bulkHelp: 'One per line or separated by commas. Use a dash or "to" for a packet range.',
  bulkPreview: (singles: number, packets: number, total: number) =>
    `Found ${plural(singles, 'single bond', 'single bonds')} and ${plural(packets, 'packet', 'packets')} ` +
    `(${plural(total, 'number', 'numbers')} in all).`,
  bulkSkipped: (n: number, sample: string) => `${plural(n, 'entry', 'entries')} skipped: ${sample}`,
  bulkSave: (n: number) => `Add ${plural(n, 'item', 'items')}`,
  bulkNothing: 'Paste some bond numbers or packet ranges to add them.',
  saved: 'Saved', savedSummary: (total: number, winning: number) =>
    `${plural(total, 'bond', 'bonds')} · ${winning} with wins`,
  noSaved: 'No saved bonds yet',
  noSavedText: 'Add your bonds and packets above. Your list stays private on this device.',
  anyDenomination: 'Any denomination', bondsCount: (n: number) => plural(n, 'bond', 'bonds'),
  won: (n: number) => `🏆 ${n} won`, noWins: 'No wins', deleteLabel: (name: string) => `Delete ${name}`,

  // Lucky lever
  pickStyle: 'Pick style', pureRandom: 'Pure random', hotDigits: 'Hot digits',
  numberLength: 'Number length', digits: (n: number) => `${n} digits`,
  luckyDraw: '★ LUCKY DRAW ★', pullDown: 'Pull the lever down', pullAllWay: 'Pull it all the way down',
  drawing: 'Drawing…', luckyPick: (num: string) => `Lucky pick: ${num}`, pullBtn: 'Pull the lever',
  startingWith: (p: string) => `Numbers starting with ${p}…`,
  rankOf: (rank: number, total: number) => `Rank #${rank} of ${total.toLocaleString()}`,
  timesWon: 'Times won', firstPrizes: '1st prizes', secondPrizes: '2nd prizes',
  lastWon: (date: string) => `Last won on ${date}`,
  wonBefore: 'This exact number has won before', yourPicks: 'Your picks', latestFirst: 'Latest first',
  freqTitle: 'Digit frequency in past draws', singleDigit: 'Single digit', firstN: (n: number) => `First ${n}`,
  mostFrequent: 'Most frequent', leastFrequent: 'Least frequent',
  freqSingle: (total: number) => `How often each digit appears anywhere in ${total.toLocaleString()} winning digits.`,
  freqGroups: (n: number, groups: number, avg: number, top: boolean) =>
    `Winning numbers grouped by their first ${n} digits: ${groups.toLocaleString()} groups, ` +
    `about ${avg.toLocaleString()} wins each on average. Showing the ${top ? 'top' : 'bottom'} 10.`,
  freqDisclaimer: 'Every draw is random, so these differences are chance. Past results cannot predict future ' +
    'numbers. Picks are just for fun.',

  // Schedule
  scheduleTitle: (year: number) => `${year} Draw Schedule`,
  scheduleSource: (source: string, issued?: string) => (issued ? `${source} · issued ${issued}` : source),
  cdns: 'Central Directorate of National Savings, Islamabad',
  nextDraw: 'NEXT DRAW', today: 'Today', tomorrow: 'Tomorrow', inDays: (n: number) => `in ${n} days`,
  nextDrawLine: (value: number, premium: boolean) => `${rupees(value)} ${premium ? 'Premium ' : ''}Prize Bond`,
  premium: 'Premium', national: 'National', allBonds: 'All bonds', wholeYear: 'Whole year',
  upcoming: 'Upcoming', completed: 'Completed', remaining: 'Remaining', totalDraws: 'Total draws',
  results: 'Results', held: 'Held', noMatch: 'No draws match', tryFilter: 'Try a different filter.',
  comingSoon: 'Schedule coming soon', notPublished: "This year's draw dates haven't been published yet.",
  holidayNote: 'If a draw falls on a public holiday, it is held on the following working day.',
  reference: (ref: string) => `Ref: ${ref}`,

  // Sponsor, settings and about
  sponsoredBy: 'SPONSORED BY', sponsoredByShort: 'Sponsored by', sponsorTagline: 'AI · Web · Mobile · Fintech',
  version: (v: string) => `Version ${v}`, visitSite: 'Visit anchorsofts.com',
  preferences: 'Preferences', language: 'Language', taxStatus: 'Tax status',
  filer: 'Filer (15%)', nonFiler: 'Non-filer (30%)',
  taxHelp: "Filers are on FBR's Active Taxpayer List (ATL). Used to estimate the prize money you receive.",
  restartNote: 'Close and reopen the app to switch the layout to right-to-left.',
  drawData: 'Draw data', includesUpToLabel: 'Includes draws up to', drawsStored: 'Draws stored',
  drawsStoredValue: (n: number, since: string) => `${n} (since ${since})`,
  winningNumbers: 'Winning numbers', dbUpdated: 'Database updated', goodToKnow: 'Good to know',
  about1: 'Prizebond-Tracker Pakistan is an independent app and is not affiliated with the National Savings ' +
    '(CDNS) or the Government of Pakistan. Always confirm a win with the official results before claiming.',
  about2: 'Your saved bonds and packets stay private on this device. The app has no accounts and collects no ' +
    'personal data.',
  about3: 'Lucky Lever picks are random and just for fun. Past results cannot predict future draws.',
  moreFromAnchor: 'More from AnchorSofts',
  promo: [
    { title: 'Apps & websites for your business', desc: 'AI, web, mobile and fintech solutions by AnchorSofts.',
      url: 'https://anchorsofts.com' },
    { title: 'Online Quran Academy', desc: 'Nazra, Hifz, Tajweed and Tafseer classes. Free trial.',
      url: 'https://quran.anchorsofts.com' },
    { title: 'Tutoring & courses', desc: 'Courses, roadmaps and expert tutors.', url: 'https://tutor.anchorsofts.com' },
    { title: 'Speech therapy', desc: 'Speech-language therapy for all ages.', url: 'https://speech.anchorsofts.com' },
  ],

  // Claim guide
  claimIntro: 'Won a prize? Here is how to collect it. Always confirm the win with the official result first.',
  claimSteps: [
    { title: 'Check the deadline', body: 'Prizes can be claimed for up to 6 years from the draw date. After that the prize lapses.' },
    { title: 'Sign the bond', body: 'Sign twice on the back of the original winning bond, then make a photocopy and sign the copy twice as well.' },
    { title: 'Prepare documents', body: 'Original signed bond, signed photocopy of the bond, a clear copy of your valid CNIC, and the prize claim form (free at the counter).' },
    { title: 'Visit the right office', body: 'Prizes up to Rs 1,250 can be claimed at National Savings centres or authorised bank branches. Larger prizes are claimed at State Bank of Pakistan (SBP BSC) field offices.' },
    { title: 'Get paid', body: 'Small prizes are usually paid the same day. Larger prizes are paid to your bank account after verification, and you get a receipt with the due date.' },
  ] as ClaimStep[],
  claimTaxTitle: 'Tax on prize money',
  claimTax: (filerNet: number, nonFilerNet: number, sample: number) =>
    `Withholding tax is deducted at payment: 15% for filers (on FBR's Active Taxpayer List) and 30% for non-filers. ` +
    `It is a final tax. Example: on ${rupees(sample)}, a filer receives ${rupees(filerNet)} and a non-filer ${rupees(nonFilerNet)}.`,
  claimFamilyTitle: 'Claiming for someone else',
  claimFamily: 'A family member can claim on the winner\'s behalf with a letter of authority form, available at the counter.',
  claimDisclaimer: 'Rules, limits and tax rates can change. Confirm with your nearest SBP BSC office or National Savings centre before you go.',

  // Camera scan
  scanHelp: 'Point the camera at the bond number and tap Capture. Hold steady in good light.',
  capture: 'Capture', retake: 'Scan again', reading: 'Reading numbers…',
  scanFound: (n: number) => `Found ${plural(n, 'number', 'numbers')}. Untick any you don't want.`,
  scanNone: 'No 6-digit numbers found. Move closer, use good light and try again.',
  scanAdd: (n: number) => `Add ${plural(n, 'bond', 'bonds')} to My Bonds`,
  scanAdded: (n: number) => `Added ${plural(n, 'bond', 'bonds')} to My Bonds.`,
  scanCheck: 'Check these now',
  cameraNeeded: 'Camera access is needed to scan your bonds.', allowCamera: 'Allow camera',
  scanUnsupported: 'Camera scanning works in the installed app from the Play Store or App Store. It is not ' +
    'available in this preview. You can still type numbers or use Bulk add.',
  scannedLabel: (date: string) => `Scanned ${date}`,
};

export type Strings = typeof en;

const ur: Strings = {
  dir: 'rtl',
  appTitle: 'پرائز بانڈ ٹریکر',
  country: 'پاکستان',

  date: (iso: string) => { const p = parts(iso); return `${p.day} ${UR_MONTHS[p.month]} ${p.year}`; },
  monthYear: (iso: string) => { const p = parts(iso); return `${UR_MONTHS[p.month]} ${p.year}`; },
  monthTitle: (yyyyMm: string) => { const p = parts(yyyyMm); return `${UR_MONTHS[p.month]} ${p.year}`; },
  weekday: (iso: string) => UR_DAYS[parts(iso).weekday],
  weekdayShort: (iso: string) => UR_DAYS[parts(iso).weekday],
  city: (name: string) => UR_CITIES[name] ?? name,
  compact: (n: number) => compactRupees(n).replace('Lac', 'لاکھ').replace('Crore', 'کروڑ'),
  prizeName: (p: number) => ['', 'پہلا انعام', 'دوسرا انعام', 'تیسرا انعام'][p],
  drawN: (n: number) => `قرعہ اندازی نمبر ${n}`,

  tabCheck: 'چیک کریں', tabDraws: 'نتائج', tabMyBonds: 'میرے بانڈز', tabLever: 'لکی لیور', tabSchedule: 'شیڈول',
  hDraws: 'قرعہ اندازی کے نتائج', hMyBonds: 'میرے بانڈز اور پیکٹ', hLever: 'لکی لیور', hSchedule: 'قرعہ اندازی شیڈول',
  hSettings: 'ترتیبات اور معلومات', hClaim: 'انعام کیسے وصول کریں', hScan: 'بانڈ اسکین کریں', hDraw: 'قرعہ اندازی', scanShort: 'اسکین',

  all: 'تمام', any: 'کوئی بھی', allYears: 'تمام سال', denomination: 'مالیت', year: 'سال',
  loading: 'لوڈ ہو رہا ہے…', newPrize: 'نیا انعام', newPrizes: (n: number) => `${n} نئے انعامات`, newTag: 'نیا',
  howToClaim: 'انعام کیسے وصول کریں',
  receive: (net: number, rate: number) => `${pct(rate)}% ٹیکس کے بعد آپ کو تقریباً ${rupees(net)} ملیں گے`,
  winMeta: (value: number, drawNo: number, date: string, city: string) =>
    `${rupees(value)} بانڈ · قرعہ اندازی ${drawNo} · ${date} · ${city}`,
  drawnOn: (date: string) => `قرعہ اندازی ${date}`,

  tagline: 'پرائز بانڈ کے نتائج، سیکنڈوں میں',
  statDraws: 'قرعہ اندازیاں', statNumbers: 'نمبرز', statUpTo: 'نتائج تک',
  includesUpTo: (date: string) => `✓ ${date} تک کی قرعہ اندازیاں شامل ہیں`,
  updatedOn: (date: string) => `اپ ڈیٹ ${date}`,
  checkYourBonds: 'اپنے بانڈز چیک کریں', bondNumber: 'بانڈ نمبر یا پیکٹ',
  lookupHint: '6 ہندسے = ایک بانڈ · 5 ہندسے = 10 بانڈ (54010 → 540101–540110) · 4 ہندسے = 100 کا پیکٹ (5401 → 540101–540200) · 1–3 ہندسے = ان سے شروع ہونے والے تمام نمبر (12 → 120000–129999)',
  resultsStarting: (prefix: string) => `${prefix} سے شروع ہونے والے نمبرز کے نتائج`,
  showingLatest: (shown: number, total: number) => `کل ${total.toLocaleString()} میں سے تازہ ترین ${shown.toLocaleString()}`,
  showMore: 'مزید دکھائیں',
  checkNumbers: 'نمبر چیک کریں', checkSaved: 'میرے محفوظ بانڈز چیک کریں', scanWithCamera: 'کیمرے سے اسکین کریں',
  errEnterNumber: '1 سے 6 ہندسے درج کریں۔',
  prizeShort: (p: number) => ['', 'پہلا', 'دوسرا', 'تیسرا'][p],
  colPrize: 'انعام', colNumber: 'بانڈ نمبر', colAmount: 'انعامی رقم', colBond: 'بانڈ', colDraw: 'قرعہ اندازی',
  colDate: 'تاریخ', colCity: 'شہر',
  addFirst: 'پہلے "میرے بانڈز" میں بانڈز یا پیکٹ شامل کریں۔',
  resultsFor: (a: string, b?: string) => (b && b !== a ? `${a} – ${b} کے نتائج` : `${a} کے نتائج`),
  resultsForSaved: (n: number) => `${n} محفوظ بانڈز/پیکٹس کے نتائج`,
  winsCount: (n: number) => `${n} انعام`,
  noPrizes: 'کوئی انعام نہیں ملا',
  noPrizesText: 'ریکارڈ میں موجود قرعہ اندازیوں میں ان نمبروں کا کوئی انعام نہیں نکلا۔ اگلی بار کے لیے نیک خواہشات!',
  fromOwner: (name: string) => `از: ${name}`,

  congrats: '🎉 مبارک ہو! آپ کے بانڈز کا انعام نکلا ہے',
  prizeMoney: (amount: number) => `${rupees(amount)} انعامی رقم`,
  afterTaxTotal: (net: number, rate: number) => `${pct(rate)}% ٹیکس کے بعد تقریباً ${rupees(net)}`,
  bannerRow: (value: number, date: string, owner: string) => `${rupees(value)} بانڈ · ${date} · ${owner}`,
  moreInMyBonds: (n: number) => `+ مزید ${n} "میرے بانڈز" میں`,
  viewAll: 'سب دیکھیں', markSeen: 'دیکھ لیا',
  confirmOfficial: 'انعام وصول کرنے سے پہلے نیشنل سیونگز کے سرکاری نتیجے سے ضرور تصدیق کریں۔',

  drawsCount: (n: number) => `${n} قرعہ اندازیاں`,
  noDraws: 'کوئی قرعہ اندازی نہیں ملی', noDrawsText: 'کوئی اور مالیت یا سال منتخب کریں۔',
  firstPrizeLabel: 'پہلا انعام',
  coverageTitle: (date: string) => `${date} تک کی قرعہ اندازیاں شامل ہیں`,
  coverageSub: (n: number, since: string) => `${since} سے اب تک ${n} قرعہ اندازیاں`,
  dbUpdatedOn: (date: string) => `ڈیٹا اپ ڈیٹ ${date}`,
  coverageRow: (drawNo: number, n: number, since: string) => `قرعہ اندازی ${drawNo} · ${since} سے ${n} محفوظ`,
  discontinued: 'بند ہو چکا', latest: 'تازہ ترین',
  prizeBond: (value: number) => `${rupees(value)} پرائز بانڈ`,
  numbersCount: (n: number) => `${n.toLocaleString()} نمبرز`,

  addTitle: 'بانڈز یا پیکٹ شامل کریں', modeSingle: 'ایک بانڈ / پیکٹ', modeBulk: 'ایک ساتھ کئی',
  nameOptional: 'نام (اختیاری)', namePlaceholder: 'مثلاً 750 روپے کا پیکٹ',
  from: 'سے', toPacket: 'تک (پیکٹ کا آخری نمبر، اختیاری)', saveBtn: 'میرے بانڈز میں محفوظ کریں',
  errValid: 'زیادہ سے زیادہ 6 ہندسوں کا درست بانڈ نمبر درج کریں۔',
  defaultBond: 'بانڈ', defaultPacket: 'پیکٹ', defaultList: (n: number) => `بانڈز کی فہرست (${n})`,
  bulkLabel: 'نمبر یا پیکٹ رینج یہاں پیسٹ کریں',
  bulkPlaceholder: '758760\n944801-944900\n123401 to 123500',
  bulkHelp: 'ہر لائن میں ایک، یا کوما سے الگ کریں۔ پیکٹ رینج کے لیے ڈیش (-) یا "to" استعمال کریں۔',
  bulkPreview: (singles: number, packets: number, total: number) =>
    `${singles} الگ بانڈز اور ${packets} پیکٹ ملے (کل ${total.toLocaleString()} نمبرز)۔`,
  bulkSkipped: (n: number, sample: string) => `${n} اندراجات چھوڑ دیے گئے: ${sample}`,
  bulkSave: (n: number) => `${n} شامل کریں`,
  bulkNothing: 'شامل کرنے کے لیے بانڈ نمبر یا پیکٹ رینج پیسٹ کریں۔',
  saved: 'محفوظ شدہ', savedSummary: (total: number, winning: number) =>
    `${total.toLocaleString()} بانڈز · ${winning} پر انعام`,
  noSaved: 'ابھی کوئی بانڈ محفوظ نہیں',
  noSavedText: 'اوپر اپنے بانڈز اور پیکٹ شامل کریں۔ آپ کی فہرست صرف اسی فون پر محفوظ رہتی ہے۔',
  anyDenomination: 'کوئی بھی مالیت', bondsCount: (n: number) => `${n.toLocaleString()} بانڈز`,
  won: (n: number) => `🏆 ${n} انعام`, noWins: 'کوئی انعام نہیں', deleteLabel: (name: string) => `${name} حذف کریں`,

  pickStyle: 'انتخاب کا طریقہ', pureRandom: 'مکمل اتفاقی', hotDigits: 'زیادہ نکلنے والے ہندسے',
  numberLength: 'نمبر کی لمبائی', digits: (n: number) => `${n} ہندسے`,
  luckyDraw: '★ لکی ڈرا ★', pullDown: 'لیور نیچے کھینچیں', pullAllWay: 'لیور پورا نیچے کھینچیں',
  drawing: 'قرعہ اندازی ہو رہی ہے…', luckyPick: (num: string) => `آپ کا لکی نمبر: ${num}`, pullBtn: 'لیور کھینچیں',
  startingWith: (p: string) => `${p} سے شروع ہونے والے نمبرز`,
  rankOf: (rank: number, total: number) => `${total.toLocaleString()} میں سے نمبر ${rank}`,
  timesWon: 'کتنی بار انعام', firstPrizes: 'پہلے انعامات', secondPrizes: 'دوسرے انعامات',
  lastWon: (date: string) => `آخری انعام ${date}`,
  wonBefore: 'یہی نمبر پہلے بھی انعام جیت چکا ہے', yourPicks: 'آپ کے نمبرز', latestFirst: 'تازہ ترین پہلے',
  freqTitle: 'گزشتہ قرعہ اندازیوں میں ہندسوں کی تعداد', singleDigit: 'ایک ہندسہ', firstN: (n: number) => `پہلے ${n}`,
  mostFrequent: 'سب سے زیادہ', leastFrequent: 'سب سے کم',
  freqSingle: (total: number) => `${total.toLocaleString()} انعامی ہندسوں میں ہر ہندسہ کتنی بار آیا۔`,
  freqGroups: (n: number, groups: number, avg: number, top: boolean) =>
    `انعامی نمبرز ان کے پہلے ${n} ہندسوں کے لحاظ سے: ${groups.toLocaleString()} گروپ، اوسطاً ہر ایک کے ` +
    `${avg.toLocaleString()} انعام۔ ${top ? 'سب سے زیادہ' : 'سب سے کم'} 10 دکھائے جا رہے ہیں۔`,
  freqDisclaimer: 'ہر قرعہ اندازی اتفاقی ہوتی ہے، اس لیے یہ فرق محض اتفاق ہے۔ پرانے نتائج سے آئندہ نمبرز کی پیشگوئی ' +
    'نہیں کی جا سکتی۔ یہ صرف تفریح کے لیے ہے۔',

  scheduleTitle: (year: number) => `قرعہ اندازی شیڈول ${year}`,
  scheduleSource: (source: string, issued?: string) => (issued ? `${source} · جاری کردہ ${issued}` : source),
  cdns: 'مرکزی ادارہ قومی بچت، اسلام آباد',
  nextDraw: 'اگلی قرعہ اندازی', today: 'آج', tomorrow: 'کل', inDays: (n: number) => `${n} دن بعد`,
  nextDrawLine: (value: number, premium: boolean) => `${rupees(value)} ${premium ? 'پریمیم ' : ''}پرائز بانڈ`,
  premium: 'پریمیم', national: 'نیشنل', allBonds: 'تمام بانڈز', wholeYear: 'پورا سال',
  upcoming: 'آنے والی', completed: 'مکمل', remaining: 'باقی', totalDraws: 'کل قرعہ اندازیاں',
  results: 'نتائج', held: 'منعقد ہو چکی', noMatch: 'کوئی قرعہ اندازی نہیں ملی', tryFilter: 'کوئی اور فلٹر آزمائیں۔',
  comingSoon: 'شیڈول جلد آ رہا ہے', notPublished: 'اس سال کی قرعہ اندازی کی تاریخیں ابھی جاری نہیں ہوئیں۔',
  holidayNote: 'اگر قرعہ اندازی کے دن عام تعطیل ہو تو قرعہ اندازی اگلے کام کے دن ہوگی۔',
  reference: (ref: string) => `حوالہ: ${ref}`,

  sponsoredBy: 'اسپانسرڈ بائی', sponsoredByShort: 'اسپانسر', sponsorTagline: 'AI · ویب · موبائل · فن ٹیک',
  version: (v: string) => `ورژن ${v}`, visitSite: 'anchorsofts.com دیکھیں',
  preferences: 'ترجیحات', language: 'زبان', taxStatus: 'ٹیکس کی حیثیت',
  filer: 'فائلر (15%)', nonFiler: 'نان فائلر (30%)',
  taxHelp: 'فائلر وہ ہیں جن کا نام ایف بی آر کی ایکٹو ٹیکس پیئر لسٹ (ATL) میں ہو۔ اس سے ملنے والی انعامی رقم کا اندازہ لگایا جاتا ہے۔',
  restartNote: 'دائیں سے بائیں ترتیب کے لیے ایپ بند کر کے دوبارہ کھولیں۔',
  drawData: 'قرعہ اندازی کا ڈیٹا', includesUpToLabel: 'شامل قرعہ اندازیاں', drawsStored: 'محفوظ قرعہ اندازیاں',
  drawsStoredValue: (n: number, since: string) => `${n} (${since} سے)`,
  winningNumbers: 'انعامی نمبرز', dbUpdated: 'ڈیٹا اپ ڈیٹ', goodToKnow: 'اہم معلومات',
  about1: 'پرائز بانڈ ٹریکر پاکستان ایک آزاد ایپ ہے اور اس کا قومی بچت (CDNS) یا حکومت پاکستان سے کوئی تعلق نہیں۔ ' +
    'انعام وصول کرنے سے پہلے ہمیشہ سرکاری نتائج سے تصدیق کریں۔',
  about2: 'آپ کے محفوظ بانڈز اور پیکٹ صرف اسی فون پر رہتے ہیں۔ ایپ میں کوئی اکاؤنٹ نہیں اور کوئی ذاتی معلومات جمع نہیں کی جاتیں۔',
  about3: 'لکی لیور کے نمبرز اتفاقی اور صرف تفریح کے لیے ہیں۔ پرانے نتائج سے آئندہ قرعہ اندازی کی پیشگوئی نہیں کی جا سکتی۔',
  moreFromAnchor: 'اینکرسافٹس کی مزید خدمات',
  promo: [
    { title: 'آپ کے کاروبار کے لیے ایپس اور ویب سائٹس', desc: 'اینکرسافٹس کی جانب سے AI، ویب، موبائل اور فن ٹیک سلوشنز۔',
      url: 'https://anchorsofts.com' },
    { title: 'آن لائن قرآن اکیڈمی', desc: 'ناظرہ، حفظ، تجوید اور تفسیر کی کلاسز۔ مفت ٹرائل۔',
      url: 'https://quran.anchorsofts.com' },
    { title: 'ٹیوشن اور کورسز', desc: 'کورسز، روڈ میپس اور ماہر اساتذہ۔', url: 'https://tutor.anchorsofts.com' },
    { title: 'اسپیچ تھراپی', desc: 'ہر عمر کے لیے اسپیچ اینڈ لینگویج تھراپی۔', url: 'https://speech.anchorsofts.com' },
  ],

  claimIntro: 'انعام نکلا ہے؟ اسے وصول کرنے کا طریقہ یہ ہے۔ پہلے سرکاری نتیجے سے تصدیق ضرور کریں۔',
  claimSteps: [
    { title: 'آخری تاریخ دیکھیں', body: 'انعام قرعہ اندازی کی تاریخ سے 6 سال تک وصول کیا جا سکتا ہے۔ اس کے بعد انعام ختم ہو جاتا ہے۔' },
    { title: 'بانڈ پر دستخط کریں', body: 'اصل انعامی بانڈ کی پشت پر دو بار دستخط کریں، پھر اس کی فوٹو کاپی بنا کر اس پر بھی دو بار دستخط کریں۔' },
    { title: 'دستاویزات تیار کریں', body: 'دستخط شدہ اصل بانڈ، دستخط شدہ فوٹو کاپی، درست شناختی کارڈ کی واضح کاپی، اور انعام کے دعوے کا فارم (کاؤنٹر پر مفت)۔' },
    { title: 'درست دفتر جائیں', body: '1,250 روپے تک کے انعامات قومی بچت مراکز یا مجاز بینک برانچوں سے وصول کیے جا سکتے ہیں۔ بڑے انعامات اسٹیٹ بینک (SBP BSC) کے فیلڈ دفاتر سے ملتے ہیں۔' },
    { title: 'ادائیگی وصول کریں', body: 'چھوٹے انعامات عموماً اسی دن مل جاتے ہیں۔ بڑے انعامات تصدیق کے بعد آپ کے بینک اکاؤنٹ میں بھیجے جاتے ہیں اور آپ کو تاریخ والی رسید ملتی ہے۔' },
  ],
  claimTaxTitle: 'انعامی رقم پر ٹیکس',
  claimTax: (filerNet: number, nonFilerNet: number, sample: number) =>
    `ادائیگی کے وقت ودہولڈنگ ٹیکس کٹتا ہے: فائلرز (ایف بی آر کی ATL میں شامل) کے لیے 15% اور نان فائلرز کے لیے 30%۔ ` +
    `یہ حتمی ٹیکس ہے۔ مثال: ${rupees(sample)} پر فائلر کو ${rupees(filerNet)} اور نان فائلر کو ${rupees(nonFilerNet)} ملیں گے۔`,
  claimFamilyTitle: 'کسی اور کی جگہ وصولی',
  claimFamily: 'خاندان کا کوئی فرد اتھارٹی لیٹر فارم کے ذریعے جیتنے والے کی جگہ انعام وصول کر سکتا ہے، یہ فارم کاؤنٹر پر دستیاب ہے۔',
  claimDisclaimer: 'قواعد، حدود اور ٹیکس کی شرحیں بدل سکتی ہیں۔ جانے سے پہلے قریبی SBP BSC دفتر یا قومی بچت مرکز سے تصدیق کریں۔',

  scanHelp: 'کیمرہ بانڈ نمبر کی طرف کریں اور "تصویر لیں" دبائیں۔ اچھی روشنی میں کیمرہ ساکن رکھیں۔',
  capture: 'تصویر لیں', retake: 'دوبارہ اسکین کریں', reading: 'نمبر پڑھے جا رہے ہیں…',
  scanFound: (n: number) => `${n} نمبر ملے۔ جو نہیں چاہیے ان کا نشان ہٹا دیں۔`,
  scanNone: 'کوئی 6 ہندسوں کا نمبر نہیں ملا۔ قریب جائیں، روشنی بہتر کریں اور دوبارہ کوشش کریں۔',
  scanAdd: (n: number) => `${n} بانڈز "میرے بانڈز" میں شامل کریں`,
  scanAdded: (n: number) => `${n} بانڈز "میرے بانڈز" میں شامل ہو گئے۔`,
  scanCheck: 'ابھی چیک کریں',
  cameraNeeded: 'بانڈز اسکین کرنے کے لیے کیمرے کی اجازت درکار ہے۔', allowCamera: 'کیمرے کی اجازت دیں',
  scanUnsupported: 'کیمرہ اسکیننگ پلے اسٹور یا ایپ اسٹور سے انسٹال کی گئی ایپ میں کام کرتی ہے، اس پیش نظارہ میں نہیں۔ ' +
    'آپ نمبر ٹائپ کر سکتے ہیں یا "ایک ساتھ کئی" استعمال کر سکتے ہیں۔',
  scannedLabel: (date: string) => `اسکین شدہ ${date}`,
};

export const STRINGS: Record<Lang, Strings> = { en, ur };

/** The current language's strings; components re-render when the language changes. */
export function useT(): Strings {
  const { settings } = useSettings();
  return STRINGS[settings.lang];
}
