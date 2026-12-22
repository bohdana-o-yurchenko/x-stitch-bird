/**
 * User-facing release notes (.claude/skills/release/RELEASING.md). The newest release goes first and its `version` must equal the
 * one in package.json (a unit test checks). Write for stitchers: what they can now do, not how it was built.
 */
export interface Release {
  version: string;
  /** YYYY-MM-DD */
  date: string;
  uk: string[];
  en: string[];
}

export const CHANGELOG: readonly Release[] = [
  {
    version: "3.0.3",
    date: "2026-12-22",
    uk: [
      "Виправлено: «Дизайни ▸ + Новий ▸ Порожній дизайн» знову відкривається, а не показує помилку.",
    ],
    en: [
      "Fixed: Designs ▸ + New ▸ Blank design opens again instead of showing an error.",
    ],
  },
  {
    version: "3.0.2",
    date: "2026-12-18",
    uk: [
      "Виправлено синхронізацію: зміни з інших пристроїв з’являються самі, без перемикання вікон.",
      "Повідомлення «Усе є на цьому пристрої» більше не з’являється після кожного збереження.",
      "Safari: схема більше не ламається під час прокручування.",
    ],
    en: [
      "Fixed sync: changes from your other devices now show up on their own, without switching windows.",
      "The “Everything is on this device” message no longer appears after every save.",
      "Safari: the chart no longer garbles while panning.",
    ],
  },
  {
    version: "3.0.1",
    date: "2026-12-16",
    uk: [
      "Виправлено: у «Замовленні» замовлене зникало замість перейти в «В дорозі».",
    ],
    en: [
      "Fixed: in Ordering, ordered items vanished instead of moving to On its way.",
    ],
  },
  {
    version: "3.0.0",
    date: "2026-12-16",
    uk: [
      "Працює без інтернету: усе зберігається одразу й синхронізується між пристроями у фоні.",
      "Застосунок можна встановити: «Цей пристрій» у панелі синхронізації.",
      "Нова сторінка «Тканини»; у редакторі можна обрати справжню тканину з каталогу.",
      "DMC Étoile, Light Effects, Satin і муліне CXC; свої нитки й бісер — у серіях.",
      "Нотатки до кольорів і тканин.",
      "Схеми тепер «Дизайни».",
      "Видалення — з «Скасувати»; картинку можна вставити через Ctrl/⌘+V; відкриваються TIFF і HEIC.",
      "Режим вишивальниці — бета-перегляд.",
    ],
    en: [
      "Works offline: everything is saved at once and synced across your devices in the background.",
      "Install the app: This device, in the sync panel.",
      "New Fabrics page; in the editor you can pick a real fabric from the catalogue.",
      "DMC Étoile, Light Effects, Satin and CXC floss; your own floss and beads in series.",
      "Notes on colours and fabrics.",
      "Patterns are now Designs.",
      "Deletes come with Undo; paste a picture with Ctrl/⌘+V; TIFF and HEIC open.",
      "Stitcher mode in beta preview.",
    ],
  },
  {
    version: "2.5.1",
    date: "2026-12-01",
    uk: [
      "Вхід кодом із пошти: поки ви берете код в іншій вкладці, вікно входу більше не скидається — адреса й крок із кодом лишаються.",
      "Схеми, Муліне, Бісер, Стібки й Перевірка застосунку мають одну спільну панель угорі: між вкладками вона не блимає й не перемальовується.",
      "Панелі вгорі не стрибають, поки застосунок з’ясовує, чи ви увійшли.",
    ],
    en: [
      "Signing in with an emailed code: the sign-in window no longer resets while you fetch the code in another tab — your email and the code step stay.",
      "Patterns, Floss, Beads, Stitches and App check share one bar at the top: switching tabs, it no longer flickers or redraws.",
      "The top bars no longer jump while the app finds out whether you’re signed in.",
    ],
  },
  {
    version: "2.5.0",
    date: "2026-12-01",
    uk: [
      "Особливі стібки: смирнський і прямий хрестик, Родос, сердечко Родос, алжирське вічко — або намалюйте свій. R повертає. Ваші — на сторінці «Особливі стібки» і в акаунті.",
      "Нова схема: оберіть, що в ній є, — основу, нитки й бісер, види стібків — або почніть із набору: «Просто», «Усе» чи збережений вами.",
      "Ключ показує лише ті види, що є в схемі; лише хрестики — і вибирати нічого.",
      "Список покупок: метри й моточки кожної нитки, пораховані стібок за стібком, з кінчиками й вашим запасом; бісер в упаковках.",
      "Пластикова канва й дерев'яні заготовки: їхня товщина враховується в нитках. «Тканина і розмір»: поля й скільки тканини відрізати.",
      "PDF для друку: «Як вишивати» крок за кроком; нитки й бісер окремо на сторінці «Матеріали».",
      "Елемент на схемі може змінити вид: хрестик — на бісер чи нитку з бісером, вузлик — на бісер між клітинками.",
      "Вбудовано муліне Аврора; каунти 25, 28, 32 і 36 через 1.",
    ],
    en: [
      "Special stitches: Smyrna and upright crosses, Rhodes, Rhodes hearts, Algerian eyes — or draw your own. R turns them. Yours are on the Special stitches page and in your account.",
      "New pattern: choose what it uses — the base, floss and beads, the kinds of stitches — or start from a preset: Simple, Everything or one you saved.",
      "The key shows only the kinds the pattern uses; crosses only — nothing to choose at all.",
      "Shopping list: metres and skeins for each thread, counted stitch by stitch, with tails and your own ease; beads in packs.",
      "Plastic canvas and wooden blanks: their thickness counts in the floss. Fabric & size: margins and how much fabric to cut.",
      "PDF to print: How to stitch, step by step; floss and beads apart on the Materials page.",
      "An entry on the chart can change its kind: a cross into a bead or floss + bead, a knot into a bead between cells.",
      "Avrora floss built in; fabric counts 25, 28, 32 and 36 over 1.",
    ],
  },
  {
    version: "2.4.0",
    date: "2026-11-24",
    uk: [
      "Довідка: відповіді на питання, як їх ставить вишивальниця, крок за кроком, із пошуком і знімками. Кнопка «?» біля заголовків відкриває потрібне питання; ☰ ▸ Довідка.",
      "Порада дня: раз на день маленька картка з клавішею чи функцією, якою ви ще не користувалися. Вимикається одним кліком; ☰ ▸ Порада дня — будь-коли.",
      "Друк: нове вікно PDF-схеми для друку з живим переглядом сторінок. Готові набори (Повна схема, Для себе, Чорно-біла, Великий друк), до 8 схем в одному файлі, обкладинка, зміст, інструкції й матеріали, A4 чи Letter.",
      "Муліне й Бісер: увесь каталог усіх брендів разом із вашими кольорами. Панель кольору: інші бренди, світліші й темніші, схожі відтінки та схеми, де він є.",
      "Відкриваються схеми Pattern Maker (.xsd): хрестики, часткові стібки, бекстіч, вузлики, бісер і кольори.",
      "«Замінити елемент…» у виділенні: два списки, як у ключі, з кількістю стібків, пошуком і клавішами.",
      "Показати на схемі: можна сховати цілі види — хрестики, часткові стібки, бекстіч, вузлики чи бісер. Піпетка й гумка схованого не чіпають.",
      "Перевірка «Поодинокі стібки»: розмір групи й відстань до свого кольору — до 2 чи 3 клітинок.",
      "Великі схеми малюються плавно: змінене перемальовується лише там, де змінилося.",
      "Нова головна сторінка для тих, хто прийшов уперше; редактор тепер за адресою /uk/editor (старі посилання працюють).",
      "Виправлено: бісер між клітинками і той самий бісер у клітинці — тепер два різні елементи ключа, і .oxs відкривається правильно.",
      "Виправлено: перевірка симетрії враховує бекстіч, бісер і вузлики; гумка на бісері між клітинками чи вузлику стирає лише його; клавіші працюють за будь-якої розкладки; Shift+1…5 — розмір пензля.",
      "Бісер Petite, Size 6 і Pebble тепер експортуються в .oxs як звичайний бісер — застосунки для читання їх більше не пропускають.",
    ],
    en: [
      "Help: answers to questions as a stitcher asks them, step by step, with search and pictures. The “?” by titles opens the right question; ☰ ▸ Help.",
      "Tip of the day: once a day, a small card with a shortcut or a feature you haven’t used yet. One click turns it off; ☰ ▸ Tip of the day brings it any time.",
      "Printing: a new window for the PDF chart to print, with a live preview of the pages. Presets (Full pattern, For me, Black & white, Large print), up to 8 charts in one file, a cover, contents, instructions and materials, A4 or Letter.",
      "Floss and Beads: the whole catalogue of every brand, with your own colours among them. A colour’s panel: other brands, lighter and darker, similar shades, and the patterns that use it.",
      "Pattern Maker charts (.xsd) open: crosses, fractional stitches, backstitch, knots, beads and colours.",
      "Replace key… in a selection: two key-like lists with stitch counts, search and keyboard keys.",
      "Show on the chart: hide whole kinds — crosses, fractional stitches, backstitch, knots or beads. The picker and eraser leave hidden ones alone.",
      "The Lone stitches check: group size, and how far its colour must be — up to 2 or 3 cells.",
      "Big charts draw smoothly: only what changed is redrawn.",
      "A new home page for first-time visitors; the editor now lives at /en/editor (old links still work).",
      "Fixed: a bead between cells and the same bead in a cell are now two key entries, and such .oxs files open correctly.",
      "Fixed: the symmetry check counts backstitch, beads and knots; the eraser on a bead between cells or a knot erases only that; shortcuts work in any keyboard layout; Shift+1…5 sets the brush size.",
      "Petite, Size 6 and Pebble beads now export to .oxs as plain beads, so reader apps no longer skip them.",
    ],
  },
  {
    version: "2.3.1",
    date: "2026-11-21",
    uk: [
      "Під час експорту в .oxs бісер із ниткою між хрестиками лишається бісером: нитку зазначено в коді символу, а не як бленд бекстічу.",
    ],
    en: [
      "When exporting to .oxs, a bead with floss between cross stitches stays a bead: the floss appears in its symbol code instead of becoming a backstitch blend.",
    ],
  },
  {
    version: "2.3.0",
    date: "2026-11-20",
    uk: [
      "Мініхрестики можна малювати перетягуванням: стібки правильно розміщуються в кожній половині клітинки.",
      "Сторінка «Чи прочитає ваш застосунок?» тепер відкривається в тій самій вкладці.",
      "Елементи ключа можна дублювати; кнопки редагування й видалення з’являються, коли ви наводите курсор або переходите до рядка клавіатурою.",
      "Інструмент «Піпетка» підсвічує стібки, бісер, вузлики й лінії під курсором, щоб було зрозуміло, що саме ви обираєте.",
      "Для звернень і питань конфіденційності тепер використовується окрема адреса ptashechka.app@gmail.com.",
    ],
    en: [
      "You can drag to draw petite stitches: stitches now land correctly in each half of a cell.",
      "The “Does your app read it?” page now opens in the same tab.",
      "You can duplicate key entries; edit and delete buttons appear when you hover over a row or focus it with the keyboard.",
      "The picker highlights stitches, beads, knots and lines under your cursor, so you can see exactly what you're picking.",
      "Support and privacy inquiries now use a dedicated address: ptashechka.app@gmail.com.",
    ],
  },
  {
    version: "2.2.0",
    date: "2026-11-19",
    uk: [
      "Додано вбудовану палітру Dimensions і «режим органайзера» для схем, що йдуть з органайзерами.",
    ],
    en: [
      "Added the Dimensions built-in palette, and an “organizer mode” for designs shipped with organizers.",
    ],
  },
  {
    version: "2.1.1",
    date: "2026-11-19",
    uk: [
      "PDF-схеми з інших програм, крок «Ключ»: PDF лишається там, куди ви його прокрутили, — не стрибає, коли обираєте наступний символ чи повертаєтеся з вкладки «Схема». Вікно більше не змінює висоту, коли рядки розгортаються.",
    ],
    en: [
      "PDF charts from other apps, the key step: the PDF stays where you scrolled it — no jumping when you pick the next symbol or come back from the Chart tab. The window no longer changes height as rows open.",
    ],
  },
  {
    version: "2.1.0",
    date: "2026-11-19",
    uk: [
      "Чи прочитає ваш застосунок? Тестові файли — .oxs, PDF для Pattern Keeper і PDF-схема для друку — з усіма видами стібків, бісеру й ліній, кожен пронумерований. Відкрийте файл у своєму застосунку для вишивання й позначте номер за номером: усе добре чи є проблеми. ☰ ▸ Чи прочитає ваш застосунок?",
      "Наприкінці — підсумок: що саме не працює, напр. «розміри бісеру». Увійшовши, можна зберігати перевірки кількох застосунків.",
      "PDF-схеми з Pattern Maker: бленди зчитуються обома нитками.",
      "Файл .oxs зберігається одразу з меню Експорт — без зайвого запитання.",
      "Файли .oxs з інших програм: бісер Preciosa, зокрема з ниткою, зчитується правильно.",
    ],
    en: [
      "Does your app read it? Test files — the .oxs, the PDF for Pattern Keeper and the PDF chart to print — with every kind of stitch, bead and line, each numbered. Open one in your cross-stitch app and go number by number: all good, or issues. ☰ ▸ Does your app read it?",
      "At the end, a summary of what exactly doesn't work, such as \"bead sizes\". Signed in, you can keep checks of several apps.",
      "PDF charts from Pattern Maker: blends are read with both threads.",
      "The .oxs saves straight from the Export menu — no extra question.",
      ".oxs files from other apps: Preciosa beads, with floss too, are read right.",
    ],
  },
  {
    version: "2.0.1",
    date: "2026-11-19",
    uk: [
      "Схема може мати до 1000 × 1000 стібків. Розмір поза межами виправляється одразу в полі, а не мовчки.",
      "Біля розмірів — Ш і В: видно, де ширина, а де висота.",
    ],
    en: [
      "Patterns can be up to 1000 × 1000 stitches. A size out of range is corrected right in the field, not silently.",
      "W and H next to sizes, so you can tell width from height.",
    ],
  },
  {
    version: "2.0.0",
    date: "2026-11-19",
    uk: [
      "Схеми з інших програм: Нова ▸ З PDF-схеми або З файлу .oxs — застосунок сам зчитає схему й ключ. PDF, збережені в пташечці, відкриваються такими, як були.",
      "PDF як референс: під схемою чи в плаваючому вікні, сторінка за сторінкою.",
      "Обліковий запис: Мої схеми, Мої нитки, Мій бісер і сторінка облікового запису. Фото й PDF зберігаються разом зі схемою.",
      "Одна схема в кількох вікнах чи на кількох пристроях лишається узгодженою: одне редагує, інші бачать зміни.",
      "Більше брендів: Anchor, Madeira, бісер Preciosa — і власні нитки та бісер.",
      "Охайніший редактор: під ключем — по одному інструменту бічної панелі; усе про файл, зокрема експорт, — у меню Схема; клавіатурні скорочення — за кнопкою з клавіатурою.",
      "Без входу — одна робоча схема в браузері; щоб зберегти її, завантажте робочий файл або увійдіть.",
      "На ноутбуці пташечку можна встановити як застосунок — власне вікно й значок: ☰ ▸ Встановити застосунок… Щоб відкритися, їй усе одно потрібен інтернет.",
      "☰ ▸ Щось пішло не так? — напишіть нам.",
      "Багато дрібних покращень і виправлень.",
    ],
    en: [
      "Patterns from other apps: New ▸ From a PDF chart or From an .oxs file — the app reads the chart and its key for you. PDFs saved from пташечка open back as they were.",
      "PDFs as references: behind the chart or in a floating window, page by page.",
      "Your account: My patterns, My threads, My beads and an Account page. Photos and PDFs are kept with the pattern.",
      "The same pattern open in several windows or on several devices stays in step: one edits, the others follow.",
      "More brands: Anchor, Madeira, Preciosa beads — and threads and beads of your own.",
      "A tidier editor: one side-panel tool at a time below the key; everything about the file, export included, in the Pattern menu; keyboard shortcuts behind the keyboard button.",
      "Without signing in, you work on one pattern in this browser; to keep it, download the work file or sign in.",
      "On a laptop, пташечка can be installed as an app — a window and an icon of its own: ☰ ▸ Install the app… It still needs the internet to open.",
      "☰ ▸ Something went wrong? — write to us.",
      "Many smaller improvements and bug fixes.",
    ],
  },
  {
    version: "1.3.0",
    date: "2026-11-16",
    uk: [
      "Вхід (за бажанням): через Google або з кодом на пошту. Після входу збережені схеми потрапляють і до вашого облікового запису, тож їх можна відкрити на будь-якому пристрої. Без входу все, як і раніше, лишається у браузері.",
      "У вікні «Відкрити збережену схему» видно, де лежить кожна схема: у цьому браузері, в обліковому записі чи там і там.",
      "Більше місця для схем: збережені схеми й чернетка тепер зберігаються в просторішому сховищі браузера, тож великі схеми більше не впираються в ліміт. Схеми, збережені раніше, переносяться самі.",
      "Політика конфіденційності — внизу головного меню.",
    ],
    en: [
      "Sign in (optional): with Google or a code by email. Once signed in, the patterns you save also go to your account, so you can open them on any device. Without signing in, everything stays in your browser as before.",
      "The Open saved pattern dialog shows where each pattern is: in this browser, in your account, or both.",
      "More room for patterns: saved patterns and the draft now live in the browser’s roomier storage, so big charts no longer hit the limit. Patterns you saved before move over by themselves.",
      "A privacy policy, at the bottom of the main menu.",
    ],
  },
  {
    version: "1.2.1",
    date: "2026-11-16",
    uk: [
      "Підказка про символи, коли вперше додаєте елемент до ключа: виберіть символ або намалюйте свій, точнісінько як на паперовій схемі.",
      "Підказки до автозаповнення нагадують: воно працює найкраще, коли кожен символ ключа такий самий, як на паперовій схемі.",
    ],
    en: [
      "A tip on symbols the first time you add an entry to the key: pick one, or draw your own exactly like the paper chart’s.",
      "Autofill’s guides now remind you: it works best when every key symbol looks exactly like the one on the paper chart.",
    ],
  },
  {
    version: "1.2.0",
    date: "2026-11-16",
    uk: [
      "Автозаповнення (Shift+F): позначте вручну кілька клітинок кожного символу, вирівняйте фото на блоці 10 × 10 і клацніть його — застосунок сам прочитає символи з фото. Ставить лише те, у чому певний; ви приймаєте чи відхиляєте, і далі наступний блок. Вчиться на ваших позначках і зберігає вивчене разом зі схемою.",
      "Перевірка схеми: порожні клітинки (до 10), поодинокі стібки й майже-симетрія — вмикаються за бажанням, згруповані, з переходом від однієї знахідки до іншої.",
      "Бісер між клітинками: намистина (з ниткою чи без) може сидіти у вузлі сітки, як французький вузлик.",
      "Mill Hill: Treasures — 269 підвісок і фігурок, кількість у пакетику для кожної серії бісеру та кілька бісерин, яких бракувало.",
      "Бекстіч: свій колір лінії для вигляду «Символи» й схеми для друку; крапкові лінії тепер добре видно.",
      "Експорт «Прев’ю — вишите»: хрестики, як справжні нитки на канві. Кожен PNG підписано «Створено в застосунку пташечка».",
      "Теми названо номерами ниток DMC — 3830, 937, 797, 3350, 550 — і нова справді чорна тема 310.",
      "Свої символи: вирізи тепер білі, а не прозорі, і схема з такими символами рухається плавніше.",
      "Трекпад: два пальці рухають схему плавно й без раптового масштабування, щипок масштабує й фото у вікні, а жест «назад» більше не вмикається.",
      "Виправлено: файл, відкритий з комп’ютера, не губиться, якщо одразу відкрити інший; чернетка не затирається, поки сторінка завантажується; список ключа лишається на тому ж місці після редагування; нова схема починається з порожнього ключа.",
    ],
    en: [
      "Autofill (Shift+F): stitch a few cells of each symbol by hand, line the photo up on a 10 × 10 block and click it — the app reads the symbols off the photo. It fills only what it’s sure about; you accept or decline, then on to the next block. It learns from what you mark and keeps what it learned with the pattern.",
      "Chart checks: empty cells (up to 10), lone stitches and near symmetry — each on when you want it, grouped, with a step from one finding to the next.",
      "Beads between cells: a bead (with or without floss) can sit on a grid point, like a French knot.",
      "Mill Hill: Treasures — 269 charms and shapes, the number of beads per package for every series, and a few beads that were missing.",
      "Backstitch: its own line colour for the Symbols view and the chart to print; dotted lines are easy to see now.",
      "“Preview image — stitched” export: crosses that look like real thread on fabric. Every PNG now says it was made in пташечка.",
      "Themes are named after DMC flosses — 3830, 937, 797, 3350, 550 — plus a new true black theme, 310.",
      "Your own symbols: cut-outs are white instead of see-through, and charts full of them move more smoothly.",
      "Trackpad: two fingers move the chart smoothly with no sudden zoom, pinch zooms photo windows too, and the “back” swipe no longer fires.",
      "Fixed: a file opened from the computer isn’t lost when you open another one straight away; the draft is never overwritten while the page loads; the key list keeps its place after an edit; a new pattern starts with an empty key.",
    ],
  },
  {
    version: "1.1.0",
    date: "2026-11-16",
    uk: [
      "PDF для Pattern Keeper: застосунок сам зчитує схему і номери ниток — нічого не треба вводити вручну.",
      "PDF-схема для друку: обкладинка з картою сторінок, символьна схема з власним ключем, символи на кольорі, кольорова схема з яскравим бекстічем і вузликами, повний ключ. Сусідні сторінки мають спільні сірі рядки, щоб їх легко скласти. Українською чи англійською.",
      "Свій символ: намалюйте його з кіл, прямокутників, трикутників, зірок, ліній і стрілок — суцільних, контурних чи вирізаних, як на паперовій схемі.",
      "Довгий ключ: пошук за номером чи назвою, сортування та групи за типом стібка.",
      "Кнопка «Зняти виділення», а «Видалити» тепер називається «Очистити клітинки».",
      "Рамку фото під схемою легше вхопити за край, а перемикач редагування фото відсунуто від кнопки «вмістити».",
      "Значки дуже світлих і дуже темних ниток добре видно в будь-якій темі, зокрема в темній.",
      "Бічна панель пам’ятає, які розділи згорнуто.",
    ],
    en: [
      "PDF for Pattern Keeper: the app reads the chart and the thread numbers by itself — nothing to type in.",
      "PDF chart to print: a cover with a page map, the symbol chart with its own key, symbols on colour, a colour chart with bright backstitch and knots, and the full key. Neighbouring pages share grey rows so they are easy to join. In Ukrainian or English.",
      "Your own symbol: draw it from circles, rectangles, triangles, stars, lines and arrows — filled, outlined or cut out, to match the paper chart.",
      "Long keys: search by number or name, sort, and group by stitch type.",
      "A “Deselect” button, and “Delete” is now called “Clear cells”.",
      "The frame of the photo behind the chart is easier to grab by its edge, and the photo edit toggle has moved away from “fit”.",
      "Icons of very light and very dark threads stay visible in every theme, including the dark one.",
      "The side panel remembers which sections you folded.",
    ],
  },
  {
    version: "1.0.0",
    date: "2026-11-15",
    uk: [
      "Перша версія пташечки — редактора для перенабору паперових схем.",
      "Ключ: муліне DMC, бісер Mill Hill, суміші ниток і нитка з бісером.",
      "Фото схеми під стібками: вирівнювання за 4 кутами, рамка для точного підганяння при наближенні, легкий поворот.",
      "Фото ключа чи схеми в окремих вікнах з маркером і затіненням уже вишитого.",
      "Хрестики, половинки, чверті, петіт, бекстіч і французькі вузлики; понад 100 символів схеми.",
      "Виділення, копіювання, переміщення й віддзеркалення; підсвічування одного кольору ключа (V).",
      "Автозбереження в браузері, версії схеми та файли .xbird для копії на пристрої.",
      "Експорт .oxs для Хрестиків і Ruta Stitch, зображення схеми й список покупок.",
      "Лічильник часу, витраченого на схему, швидкий посібник, українська й англійська, п’ять кольорових тем.",
    ],
    en: [
      "The first version of пташечка — an editor for e-copies of paper charts.",
      "The key: DMC floss, Mill Hill beads, blends and floss + bead.",
      "The chart photo behind your stitches: straighten by 4 corners, a frame for precise fitting when zoomed in, slight rotation.",
      "Photos of the key or the chart in their own windows, with a marker and shading of what’s already stitched.",
      "Full and half crosses, quarters, petites, backstitch and French knots; over 100 chart symbols.",
      "Select, copy, move and mirror; highlight one key colour at a time (V).",
      "Autosave in the browser, pattern versions and .xbird files to keep a copy on your device.",
      "Export .oxs for Хрестики and Ruta Stitch, chart images and a shopping list.",
      "Time spent on each pattern, a quick-start guide, Ukrainian and English, five colour themes.",
    ],
  },
];

/** -1 / 0 / 1 for semantic versions like "1.2.3" (missing parts count as 0). */
export function compareVersions(a: string, b: string): number {
  const pa = a.split(".").map(Number), pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return Math.sign(d);
  }
  return 0;
}

/** Releases newer than `seen`, newest first; all of them when nothing was seen yet. */
export const releasesSince = (seen: string | null): Release[] => CHANGELOG.filter((r) => !seen || compareVersions(r.version, seen) > 0);
