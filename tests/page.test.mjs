// Прогон настоящего page/index.js на заглушках API часов: главный экран (🧬 💀 🩸 / 🏠 🤖 📖, очередь одного размера в один-два ряда; у очереди только долгие нажатия:
// слева — ввод, по центру — автостарт, справа — удаление), вызов очереди из ячейки долгим нажатием, розовый экран занятия, пауза 🩸, зелёная пятиминутная пауза.
// Длительность занятия всегда полчаса; настройки длительности, тестового режима и журнала нет.
// Запуск: node --import ./tests/register.mjs tests/page.test.mjs   (из папки приложения)
import assert from 'node:assert'

let n = 0
async function t(name, f) { await f(); n++; console.log('ok  ' + name) }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const alive = () => globalThis.__W.filter((w) => w.alive)
const shown = () => alive().filter((w) => w.visible)
const buttons = () => shown().filter((w) => w.type === 'BUTTON')
const texts = () => shown().filter((w) => w.type === 'TEXT').map((w) => w.props.text)
const imgs = () => shown().filter((w) => w.type === 'IMG').map((w) => w.props.src)
// время страницы можно «перематывать»: Date.now() сдвигается на skew (иначе пять минут не дождаться)
let skew = 0
const realNow = Date.now
Date.now = () => realNow() + skew
const press = (w) => w.props.click_func()
const hold = (w) => w.props.longpress_func()
const byImg = (src) => buttons().find((w) => w.props.normal_src === src)
// полоски над очередью (чёрная кнопка на всю ширину, невысокая) больше нет: проверяем, что такой кнопки на экране не появилось
const topBtn = () => buttons().find((w) => w.props.w === 432 && w.props.h < 200 && w.props.text === '' && w.props.normal_color === 0)
// три зоны очереди (чёрные кнопки без картинки, не 120 и не 432 шириной), слева направо
const zoneBtn = (c) => buttons().filter((w) => w.props.normal_color === 0 && w.props.text === '' && w.props.w < 432 && w.props.w !== 120 && !w.props.normal_src).sort((a, b) => a.props.x - b.props.x)[c]
// значки очереди на экране: номера эмодзи в порядке чтения (сверху вниз, слева направо); 6 — значок 🔄
const queueBtns = () => buttons().filter((w) => /^q\d\.png$/.test(String(w.props.normal_src))).sort((a, b) => a.props.y - b.props.y || a.props.x - b.props.x)
const queueNow = () => queueBtns().map((w) => +String(w.props.normal_src)[1])
const PINK = 0xffbfe1
const GREEN = 0x3bf76d
const runBtn = () => buttons().find((w) => w.props.normal_color === PINK && w.props.w === 396)      // розовый экран с цифрами: идёт занятие
const pinkTop = () => buttons().find((w) => w.props.normal_color === PINK && w.props.w === 432)    // верхняя часть розового экрана (зелёная пауза)
const greenBtn = () => buttons().find((w) => w.props.normal_color === GREEN && w.props.w === 396)  // зелёный экран с цифрами

const phone = { online: true, got: [] }
globalThis.__REQ = (p) => {
  phone.got.push(p)
  if (!phone.online) return Promise.reject(new Error('offline'))
  if (p.t === 'sync') return Promise.resolve({ ok: true, reply: { t: 'sync', f: { b: 0, p: {} }, g: { n: 0, h: 0 } } })
  return Promise.resolve({ ok: true, reply: { t: 'ack', id: p.id, f: { b: 0, p: {} }, g: { n: 0, h: 0 } } })
}
globalThis.Page = (o) => { globalThis.__PAGE = o }
await import('../page/index.js')
const page = globalThis.__PAGE
const sent = (type) => phone.got.filter((p) => p.t === type)

await t('запуск: главный экран построен, магазина, баланса 🌸 и серого экрана нет; розового и зелёного экранов на весь экран нет', async () => {
  page.onInit()
  page.build()
  await sleep(20)
  assert.equal(globalThis.__STATUSBAR, false)
  for (let i = 0; i < 6; i++) assert.equal(byImg('i' + i + '.png') !== undefined, true)   // шесть кнопок на месте
  const all = alive().map((w) => String(w.props.normal_src || w.props.src))
  assert.equal(all.some((s) => /^(sh\d|fl|fs|m\d)\.png$/.test(s)), false)                 // картинок магазина, цветочков и маленьких значков очереди нет
  assert.equal(shown().filter((w) => w.type === 'BUTTON' && [PINK, GREEN, 0x8c8c8c].includes(w.props.normal_color)).length, 0)
  assert.equal(shown().filter((w) => w.type === 'TEXT' && w.props.text !== '').length, 0)   // на главном экране нет ни баланса, ни цифр
})

await t('кнопки: 🧬 💀 🩸 / 🏠 🤖 📖 стоят там же, где стояли (первый ряд 192, второй 337 на странице со сдвигом экрана), размер 120', async () => {
  const y0 = byImg('i0.png').props.y
  assert.equal(byImg('i3.png').props.y - y0, 145)                 // кнопка 120 + зазор 25, как раньше
  assert.equal(byImg('i1.png').props.y, y0)
  assert.equal(byImg('i2.png').props.y, y0)
  assert.equal(byImg('i4.png').props.y, byImg('i3.png').props.y)
  assert.equal(byImg('i5.png').props.y, byImg('i3.png').props.y)
  assert.equal(byImg('i3.png').props.x, 8)                        // 🏠 — слева во втором ряду
  assert.equal(byImg('i4.png').props.x, 138)                      // 🤖 — по центру
  assert.equal(byImg('i5.png').props.x, 268)                      // 📖 — справа
  assert.equal(byImg('i0.png').props.w, 120)
  assert.equal(byImg('i6.png'), undefined)                        // 🧭 и прочих лишних кнопок нет
  assert.equal(topBtn(), undefined)                               // полоски над очередью («автостарт» коротким нажатием) больше нет
  const z = zoneBtn(1)
  assert.equal(z.props.y + z.props.h <= y0, true)                 // зоны очереди целиком над кнопками занятий
  assert.equal(z.props.y <= -31, true)                            // и начинаются от самого верха экрана (место бывшей полоски стало частью очереди)
})

const DARK = 0x262626                                              // строка списка не выбрана
const MINT = 0x47d175                                              // выбрана один раз: зелёная
const DEEP = 0x0eaa42                                              // выбрана дважды: гуще и темнее того же оттенка
const listRows = () => buttons().filter((w) => w.props.radius === 10 && w.props.text === '').sort((a, b) => a.props.y - b.props.y)   // строки открытого списка очередей
const rowIcons = (row) => alive().filter((w) => w.type === 'IMG' && w.visible && /^m\d\.png$/.test(w.props.src) && w.props.y >= row.props.y && w.props.y < row.props.y + row.props.h).sort((a, b) => (a.props.y - b.props.y) || (a.props.x - b.props.x)).map((w) => +w.props.src[1])
const rowCross = (row) => buttons().find((w) => w.props.normal_src === 'xx.png' && w.props.y === row.props.y)
const rowColor = (row) => (row.props.normal_color === DEEP ? 'deep' : (row.props.normal_color === MINT ? 'mint' : (row.props.normal_color === DARK ? 'plain' : '?')))
const areaBg = () => buttons().filter((w) => w.props.normal_color === 0x050505 && w.props.text === '' && w.props.w > 300 && w.props.h > 150 && !w.props.normal_src).pop()   // область занятий (фон); при открытом списке — его фон, он лежит выше
const cellsShown = () => byImg('i0.png') !== undefined
const openList = async (i) => { press(byImg('i' + i + '.png')); await sleep(30) }
const closeList = async () => { hold(listRows()[0]); await sleep(30) }                     // долгое нажатие в списке — выход
// ввести очередь кнопками и сохранить долгим нажатием по области занятий (или по кнопке): ввод закрывается сам
const saveQueueByUi = async (items, how) => {
  hold(zoneBtn(0))
  await sleep(10)
  for (const k of items) press(byImg('i' + k + '.png'))
  await sleep(10)
  if (how === 'cell') hold(byImg('i' + items[0] + '.png')); else hold(areaBg())
  await sleep(30)
}

await t('пустые очереди: нажатие на кнопки занятий ничего не открывает (списка нет, настройки нет); долгое нажатие запускает моно-секундомер: 00:00 вперёд без предела, телефону по ходу ничего не уходит', async () => {
  press(zoneBtn(1))                                              // очередь пуста — автостарт ничего
  await sleep(10)
  assert.equal(runBtn(), undefined)
  assert.equal(texts().some((x) => /мин/.test(x)), false)
  for (let i = 0; i < 6; i++) press(byImg('i' + i + '.png'))     // сохранённых очередей нет — список не открывается
  await sleep(30)
  assert.equal(listRows().length, 0)
  assert.equal(cellsShown(), true)
  assert.equal(runBtn(), undefined)
  assert.equal(queueNow().length, 0)
  await sleep(2100)
  const before = phone.got.length
  hold(byImg('i0.png'))                                          // долгое — запуск моно
  await sleep(40)
  const r = runBtn()
  assert.equal(r !== undefined, true)
  assert.equal(/^00:0\d$/.test(r.props.text), true)              // секундомер с 00:00, а не обратный отсчёт 30:00
  assert.equal(imgs().includes('o0.png'), true)
  skew += 90 * 1000
  await sleep(1300)
  assert.equal(/^01:[3-4]\d$/.test(runBtn().props.text), true)   // вперёд: 01:30 и дальше
  skew += 60 * 60 * 1000
  await sleep(1300)
  const longText = runBtn().props.text
  assert.equal(/^1:0[12]:\d\d$/.test(longText), true)            // с часа — ч:мм:сс, без предела
  assert.equal(runBtn().props.text_size, 76)                      // и шрифт меньше, чтобы поместилось
  assert.equal(phone.got.length, before)                         // пока идёт — телефону ничего
  await sleep(900)
  hold(runBtn())                                                 // остановка: всё время уходит телефону
  await sleep(1500)
  assert.equal(runBtn(), undefined)
  assert.equal(phone.got.length > before, true)
  await sleep(2100)
})

await t('ввод очереди: долгое нажатие по области занятий (по кнопке или между кнопками) сохраняет очередь в первую свободную ячейку и сам закрывает ввод; список по занятию показывает очереди с ним', async () => {
  hold(zoneBtn(0))                                               // ввод
  await sleep(10)
  for (const k of [0, 1, 2]) press(byImg('i' + k + '.png'))
  await sleep(10)
  assert.deepEqual(queueNow(), [0, 1, 2])                        // введённое видно на экране
  hold(zoneBtn(2))                                               // долгое справа — сбросить введённое
  await sleep(10)
  assert.deepEqual(queueNow(), [])
  for (const k of [0, 1, 2]) press(byImg('i' + k + '.png'))
  await sleep(10)
  hold(areaBg())                                                 // долгое по области занятий (между кнопками): сохранить
  await sleep(30)
  assert.deepEqual(queueNow(), [0, 1, 2])                        // она же — текущая очередь: ввод закончился сам
  press(byImg('i0.png'))                                         // обычное нажатие — уже не ввод (иначе добавилось бы), а список
  await sleep(30)
  assert.equal(listRows().length, 1)                             // одна очередь с 🧬
  assert.deepEqual(rowIcons(listRows()[0]), [0, 1, 2])
  assert.equal(cellsShown(), false)                              // кнопки занятий на время списка спрятаны
  assert.equal(rowColor(listRows()[0]), 'plain')                 // пока не выбрана (текущая очередь собрана не отсюда)
  assert.deepEqual(queueNow(), [0, 1, 2])
  await closeList()
  assert.equal(listRows().length, 0)
  assert.equal(cellsShown(), true)
  await sleep(900)
  // сохранение долгим нажатием по кнопке занятия — тоже: ячейка 2, ввод закрывается
  await saveQueueByUi([3, 4], 'cell')
  assert.deepEqual(queueNow(), [3, 4])
  await sleep(2100)                                              // после долгого нажатия на кнопке её отпускание ещё 2 секунды не считается нажатием
  press(byImg('i3.png'))
  await sleep(30)
  assert.equal(listRows().length, 1)
  assert.deepEqual(rowIcons(listRows()[0]), [3, 4])
  await closeList()
  await sleep(900)
  // пустую очередь сохранить нельзя; ввод остаётся
  hold(zoneBtn(0))
  await sleep(10)
  hold(areaBg())
  await sleep(30)
  press(byImg('i5.png'))                                         // всё ещё ввод: нажатие добавляет, а не открывает список
  await sleep(10)
  assert.deepEqual(queueNow(), [5])
  hold(zoneBtn(2))                                               // сброс введённого
  await sleep(10)
  hold(zoneBtn(0))                                               // выход без сохранения
  await sleep(10)
  assert.equal(listRows().length, 0)
})

await t('сохранение: шесть ячеек, седьмая очередь не сохраняется (ввод остаётся); освободившаяся посередине ячейка занимается первой, остальные не сдвигаются; фильтр показывает до шести строк', async () => {
  await sleep(2100)
  await saveQueueByUi([5, 0], 'area')                            // ячейка 3
  await sleep(900)
  await saveQueueByUi([2, 2], 'area')                            // ячейка 4
  await sleep(900)
  await saveQueueByUi([1, 3, 5], 'area')                         // ячейка 5
  await sleep(900)
  await saveQueueByUi([4], 'area')                               // ячейка 6
  await sleep(900)
  // седьмая: все шесть заняты — не сохраняется и ввод не закрывается
  hold(zoneBtn(0))
  await sleep(10)
  for (const k of [0, 0, 0]) press(byImg('i' + k + '.png'))
  hold(areaBg())
  await sleep(30)
  press(byImg('i2.png'))                                         // ввод ещё идёт: добавляется
  await sleep(10)
  assert.deepEqual(queueNow(), [0, 0, 0, 2])
  hold(zoneBtn(2))
  await sleep(10)
  hold(zoneBtn(0))
  await sleep(10)
  await sleep(900)
  // фильтр по 📖: ячейки 3 и 5 (по порядку ячеек)
  press(byImg('i5.png'))
  await sleep(30)
  assert.equal(listRows().length, 2)
  assert.deepEqual(rowIcons(listRows()[0]), [5, 0])
  assert.deepEqual(rowIcons(listRows()[1]), [1, 3, 5])
  hold(rowCross(listRows()[0]))                                  // долгое нажатие и на крестике — выход, а не удаление
  await sleep(30)
  assert.equal(listRows().length, 0)
  await sleep(900)
  press(byImg('i5.png'))
  await sleep(30)
  assert.equal(listRows().length, 2)                             // очередь на месте
  press(rowCross(listRows()[0]))                                 // крестик: удалить очередь [📖 🧬] (ячейка 3)
  await sleep(30)
  assert.equal(listRows().length, 1)
  assert.deepEqual(rowIcons(listRows()[0]), [1, 3, 5])
  await closeList()
  await sleep(900)
  await saveQueueByUi([4, 5], 'area')                            // новая — в освободившуюся ячейку 3, а не в конец
  await sleep(900)
  press(byImg('i5.png'))
  await sleep(30)
  assert.equal(listRows().length, 2)
  assert.deepEqual(rowIcons(listRows()[0]), [4, 5])              // ячейка 3 (новая) стоит перед ячейкой 5
  assert.deepEqual(rowIcons(listRows()[1]), [1, 3, 5])           // остальные не сдвинулись
  await closeList()
  await sleep(900)
  press(byImg('i4.png'))                                         // 🤖: ячейки 2, 3, 6
  await sleep(30)
  assert.deepEqual(listRows().map((r) => rowIcons(r)), [[3, 4], [4, 5], [4]])
  assert.equal(listRows().length <= 6, true)
  await closeList()
})

await t('выбор очередей в списке: нажатие выбирает и делает очередь текущей; выбрано до двух (бело-зелёным), дважды выбранная — густым зелёным; при третьей первая выпадает; выбор живёт между списками; ничего само не закрывается; долгое нажатие — выход', async () => {
  await sleep(900)
  press(byImg('i0.png'))                                         // 🧬: ячейки 1 [🧬💀🩸] и ... только она
  await sleep(30)
  assert.equal(listRows().length, 1)
  press(listRows()[0])
  await sleep(30)
  assert.deepEqual(queueNow(), [0, 1, 2])                        // выбранная — текущая
  assert.equal(rowColor(listRows()[0]), 'mint')                  // подсвечена бело-зелёным
  assert.equal(listRows().length, 1)                             // список остался открыт (автоматического выхода нет)
  press(listRows()[0])                                           // ещё раз ту же — удвоена
  await sleep(30)
  assert.deepEqual(queueNow(), [0, 1, 2, 0, 1, 2])
  assert.equal(rowColor(listRows()[0]), 'deep')                  // густой зелёный
  await closeList()
  await sleep(900)
  // другой список (по 💀: ячейки 1 и 5), выбор из первого сохраняется
  press(byImg('i1.png'))
  await sleep(30)
  assert.equal(listRows().length, 2)
  assert.deepEqual(rowIcons(listRows()[0]), [0, 1, 2])
  assert.deepEqual(rowIcons(listRows()[1]), [1, 3, 5])
  assert.equal(rowColor(listRows()[0]), 'deep')                  // ячейка 1 по-прежнему выбрана дважды
  assert.equal(rowColor(listRows()[1]), 'plain')
  press(listRows()[1])                                           // выбрали ячейку 5: из двух выбранных (1, 1) первая выпадает → остаются 1 и 5
  await sleep(30)
  assert.deepEqual(queueNow(), [0, 1, 2, 1, 3, 5])
  assert.equal(rowColor(listRows()[0]), 'mint')                  // теперь ячейка 1 выбрана один раз
  assert.equal(rowColor(listRows()[1]), 'mint')
  await closeList()
  await sleep(900)
  // выбор по трём: 1, 5, затем ячейка 2 — остаются 5 и 2
  press(byImg('i3.png'))                                         // 🏠: ячейки 2 [🏠🤖] и 5 [💀🏠📖], а 3 — [🤖 📖]? нет, по 🏠: 2 и 5
  await sleep(30)
  assert.equal(listRows().length, 2)
  assert.deepEqual(rowIcons(listRows()[0]), [3, 4])
  assert.deepEqual(rowIcons(listRows()[1]), [1, 3, 5])
  assert.equal(rowColor(listRows()[1]), 'mint')                  // ячейка 5 выбрана (в первом списке)
  press(listRows()[0])                                           // выбрали ячейку 2: из (1, 5) выпадает 1 → остаются 5 и 2
  await sleep(30)
  assert.deepEqual(queueNow(), [1, 3, 5, 3, 4])
  assert.equal(rowColor(listRows()[0]), 'mint')
  assert.equal(rowColor(listRows()[1]), 'mint')
  hold(areaBg())                                                 // долгое нажатие где угодно в списке — выход
  await sleep(30)
  assert.equal(listRows().length, 0)
  assert.equal(cellsShown(), true)
  assert.deepEqual(queueNow(), [1, 3, 5, 3, 4])                  // очередь осталась
  assert.equal(globalThis.__W.every((w) => w.alive), true)       // ни один виджет не удалён: список только прячется (удаление из обработчика нажатия перезагружало часы)
  await sleep(900)
  // журнал самодиагностики: свайп вправо на главном экране (или долгое нажатие между кнопками занятий) — показать; последняя запись не оборвана («…» на конце);
  // любое нажатие или свайп вправо закрывает; кнопка «Копировать» показывает QR-код с записями
  const jr = () => buttons().filter((w) => w.props.normal_color === 0x101010).sort((a, b) => a.props.y - b.props.y).map((w) => w.props.text)
  assert.equal(globalThis.__GESTURE('R'), true)                  // свайп вправо погашен (приложение не закрывается) и открыл журнал
  await sleep(40)
  assert.equal(jr().length, 10)
  assert.equal(jr()[0].startsWith('Журнал'), true)
  assert.equal(jr().some((l) => /список/.test(l)), true)
  assert.equal(jr().some((l) => /закрыть: экран перерисован/.test(l)), true)   // подробные отметки вокруг выхода из списка
  assert.equal(/…$/.test(jr()[jr().length - 1]), false)          // последняя запись — не «начали и не закончили»: всё завершено
  assert.equal(jr().some((l) => /^\d\d:\d\d:\d\d /.test(l)), true)   // с временем
  const copyBtn = buttons().find((w) => w.props.text === 'Копировать')
  assert.equal(copyBtn !== undefined, true)
  assert.equal(copyBtn.props.y > buttons().filter((w) => w.props.normal_color === 0x101010).map((w) => w.props.y).sort((a, b) => b - a)[0], true)   // кнопка под записями
  press(copyBtn)                                                 // «Копировать»: QR-код
  await sleep(40)
  const qrs = alive().filter((w) => w.type === 'QRCODE' && w.visible)
  assert.equal(qrs.length, 1)
  assert.equal(qrs[0].props.content.startsWith('U613 2.7\n'), true)   // в начале версия, дальше последние записи
  assert.equal(qrs[0].props.content.includes('список'), true)
  assert.equal(qrs[0].props.content.length < 700, true)          // помещается в QR-код умеренной плотности
  press(buttons().find((w) => w.props.text === 'Закрыть (нажмите)'))
  await sleep(30)
  assert.equal(alive().filter((w) => w.type === 'QRCODE' && w.visible).length, 0)
  assert.equal(jr().length, 10)                                  // журнал остался
  assert.equal(globalThis.__GESTURE('R'), true)                  // свайп вправо при открытом журнале закрывает его
  await sleep(30)
  assert.equal(jr().length, 0)
  assert.equal(cellsShown(), true)
  hold(areaBg())                                                 // вручную: долгое нажатие между кнопками
  await sleep(30)
  assert.equal(jr().length, 10)
  press(buttons().filter((w) => w.props.normal_color === 0x101010)[3])   // нажатие в любом месте закрывает
  await sleep(30)
  assert.equal(jr().length, 0)
  await sleep(900)
  // удаление выбранной очереди снимает выбор, текущая очередь остаётся как есть
  press(byImg('i3.png'))
  await sleep(30)
  press(rowCross(listRows()[0]))                                 // удалить [🏠🤖] (ячейка 2)
  await sleep(30)
  assert.equal(listRows().length, 1)
  assert.equal(rowColor(listRows()[0]), 'plain')                 // выбор снят
  assert.deepEqual(queueNow(), [1, 3, 5, 3, 4])
  await closeList()
  await sleep(900)
  // список пустеет — закрывается сам, кнопки возвращаются
  press(byImg('i0.png'))
  await sleep(30)
  press(rowCross(listRows()[0]))                                 // удалить единственную с 🧬 [🧬💀🩸]
  await sleep(30)
  assert.equal(listRows().length, 0)
  assert.equal(cellsShown(), true)
  await sleep(900)
  press(byImg('i0.png'))                                         // 🧬 больше ни в одной очереди нет — список не открывается
  await sleep(30)
  assert.equal(listRows().length, 0)
  assert.equal(queueNow().length > 0, true)                      // текущая очередь не пропала
})

await t('список очередей — отдельный экран на весь экран: пять строк максимальной высоты и ширины, значки крупные, текущая очередь сверху не мешает; первое выделение — зелёное, второе — гуще; шестая подходящая очередь не видна', async () => {
  await sleep(900)
  // очистить все ячейки (через крестики в списках), потом сохранить шесть очередей, в каждой есть 🧬
  for (let i = 0; i < 6; i++) {
    for (let g = 0; g < 8; g++) {
      press(byImg('i' + i + '.png'))
      await sleep(30)
      if (!listRows().length) break
      press(rowCross(listRows()[0]))
      await sleep(30)
      if (listRows().length) { await closeList(); await sleep(900) }
    }
  }
  assert.equal(listRows().length, 0)
  assert.equal(cellsShown(), true)
  await sleep(900)
  for (const q of [[0, 1, 2, 3, 4], [0, 1, 2, 3, 5], [0, 1, 2, 4, 5], [0, 1, 3, 4, 5], [0, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5]]) {
    await saveQueueByUi(q, 'area')
    await sleep(900)
  }
  press(byImg('i0.png'))
  await sleep(40)
  const rows = listRows()
  assert.equal(rows.length, 5)                                   // пять строк (шестая подходящая не видна)
  assert.equal(rows.some((r) => rowIcons(r).length === 6), false)   // та, что в шестой ячейке (шесть значков), не показана
  const bg = areaBg()
  assert.equal(bg.props.h, 514)                                  // фон списка — весь экран
  const h = rows[0].props.h
  assert.equal(h >= 80, true)                                    // строки высокие: удобно попадать
  assert.equal(rows.every((r) => r.props.h === h && r.props.w >= 360), true)   // все одинаковые и почти на всю ширину
  const gap = rows[1].props.y - rows[0].props.y - h
  assert.equal(rows.every((r, k) => k === 0 || r.props.y - rows[k - 1].props.y - h === gap), true)
  const span = rows[4].props.y + h - rows[0].props.y
  assert.equal(span >= bg.props.h - 40, true)                    // занимают почти всю высоту экрана
  const icons = alive().filter((w) => w.type === 'IMG' && w.visible && /^m\d\.png$/.test(w.props.src))
  assert.equal(icons.length, 25)                                 // пять строк по пять значков
  assert.equal(icons.every((w) => w.props.w >= 36), true)        // значки крупные
  assert.equal(rows.every((r) => rowColor(r) === 'plain'), true)
  press(rows[0])                                                 // выбрана: зелёная, не бело-зелёная
  await sleep(30)
  assert.equal(rowColor(listRows()[0]), 'mint')
  assert.equal(listRows()[0].props.normal_color, 0x47d175)
  const rgb = listRows()[0].props.normal_color
  assert.equal(((rgb >> 8) & 255) - Math.max((rgb >> 16) & 255, rgb & 255) >= 60, true)   // зелёного заметно больше остальных цветов
  press(rows[0])                                                 // дважды: гуще
  await sleep(30)
  assert.equal(rowColor(listRows()[0]), 'deep')
  assert.equal(listRows()[0].props.normal_color, 0x0eaa42)
  assert.deepEqual(queueNow().length > 0, true)
  await closeList()
  assert.equal(cellsShown(), true)
  await sleep(900)
})

await t('автостарт — короткое нажатие по центру очереди; отпускание пальца не ставит паузу; идёт розовый экран: нажатие — пауза 🩸 и возврат, долгое нажатие — остановка и выключение автостарта', async () => {
  await sleep(2100)
  const q = queueNow()                                           // текущая очередь из выбранных в списке
  assert.equal(q.length >= 5, true)
  press(zoneBtn(1))
  await sleep(30)
  assert.equal(runBtn() !== undefined, true)                     // занятие из начала очереди пошло
  assert.equal(runBtn().props.text, '30:00')                     // полчаса, цифры мм:сс
  assert.equal(imgs().includes('o2.png'), false)                 // автостарт коротким нажатием: никакого лишнего нажатия потом нет, пауза 🩸 не включилась
  assert.deepEqual(queueNow().length > 0, true)                  // над цифрами остаток очереди
  assert.equal(imgs().includes('o' + q[0] + '.png'), true)       // под цифрами эмодзи идущего занятия
  await sleep(900)
  const before = queueNow()
  press(runBtn())                                                // нажатие: временная пауза 🩸, очередь та же
  await sleep(30)
  assert.equal(imgs().includes('o2.png'), true)
  assert.deepEqual(queueNow(), before)
  press(runBtn())                                                // повторное нажатие: возврат
  await sleep(30)
  assert.equal(imgs().includes('o' + q[0] + '.png'), true)
  hold(runBtn())                                                 // стоп занятия — долгое нажатие
  await sleep(30)
  assert.equal(runBtn(), undefined)
})

await t('очередь: долгое нажатие справа — удалить очередь (короткое справа — длинный отдых, его проверяет отдельный тест)', async () => {
  await sleep(900)
  const q0 = queueNow()
  assert.equal(q0.length > 0, true)
  assert.equal(runBtn(), undefined)
  assert.equal(buttons().filter((w) => w.props.text_size === 18).length, 0)   // журнала нет
  assert.equal(texts().some((x) => /мин/.test(x)), false)        // экрана настройки нет
  assert.equal(zoneBtn(0) !== undefined, true)                   // всё ещё главный экран
  hold(zoneBtn(2))                                               // долгое справа — удалить очередь (после остановки занятия автостарт выключен, иначе очередь не удалилась бы)
  await sleep(10)
  assert.deepEqual(queueNow(), [])
})

await t('очередь, центр: короткое — автостарт (пустая очередь и ввод очереди — ничего); остановка оставляет очередь', async () => {
  press(zoneBtn(1))                                              // очередь пуста
  await sleep(30)
  assert.equal(runBtn(), undefined)
  await sleep(900)
  hold(zoneBtn(0))                                               // ввод: 🧬 🩸
  press(byImg('i0.png'))
  press(byImg('i2.png'))
  press(zoneBtn(1))                                              // во время ввода центр молчит
  await sleep(30)
  assert.equal(runBtn(), undefined)
  assert.deepEqual(queueNow(), [0, 2])
  hold(zoneBtn(0))                                               // выход из ввода
  await sleep(10)
  press(zoneBtn(1))
  await sleep(30)
  assert.equal(runBtn() !== undefined, true)
  assert.equal(imgs().includes('o0.png'), true)                  // пошло первое из очереди: 🧬
  assert.deepEqual(queueNow(), [0, 2])
  hold(runBtn())                                                 // остановка совсем
  await sleep(30)
  assert.equal(runBtn(), undefined)
  assert.deepEqual(queueNow(), [0, 2])                           // очередь осталась
  hold(zoneBtn(2))
  await sleep(10)
  assert.deepEqual(queueNow(), [])
})

await t('моно-занятие (секундомер): цифры мм:сс идут вперёд от 00:00; настройки и тестового режима нет', async () => {
  await sleep(900)
  hold(byImg('i2.png'))
  await sleep(30)
  const r = runBtn()
  assert.equal(r !== undefined && /^00:0\d$/.test(r.props.text), true)
  hold(r)
  await sleep(30)
  assert.equal(runBtn(), undefined)
})

await t('идёт 🩸 (обычный запуск): нажатие на цифры розового экрана ничего не делает; цифры мм:сс, внизу 🩸, вверху 🔄🩸', async () => {
  await sleep(900)
  hold(byImg('i2.png'))                                         // занятие 🩸 идёт
  await sleep(900)                                              // отпускание пальца после долгого нажатия (оно запустило занятие) ещё 0,8 секунды нажатием не считается
  assert.equal(runBtn() !== undefined, true)
  assert.equal(zoneBtn(0), undefined)                            // главный экран закрыт розовым
  assert.deepEqual(queueNow(), [6, 2])                           // 🔄🩸 над цифрами
  assert.equal(imgs().includes('o2.png'), true)                  // 🩸 под цифрами
  assert.equal(runBtn().props.color, 0xffffff)                   // цифры белые
  press(runBtn())                                                // 🩸 уже идёт — ничего не происходит
  await sleep(30)
  assert.equal(runBtn() !== undefined, true)
  assert.equal(imgs().includes('o2.png'), true)
  hold(runBtn())
  await sleep(30)
  assert.equal(runBtn(), undefined)
})

await t('🏠 — обычное занятие: кнопка запускает розовый экран с 🏠 (🔄🏠 сверху, o3 снизу); нажатие на цифры — пауза 🩸 и возврат; серого экрана нет', async () => {
  await sleep(900)
  hold(byImg('i3.png'))
  await sleep(900)                                              // отпускание пальца после долгого нажатия (оно запустило занятие) ещё 0,8 секунды нажатием не считается
  assert.equal(runBtn() !== undefined, true)
  assert.equal(buttons().some((w) => w.props.normal_color === 0x8c8c8c), false)
  assert.deepEqual(queueNow(), [6, 3])
  assert.equal(imgs().includes('o3.png'), true)
  press(runBtn())                                                // пауза 🩸
  await sleep(30)
  assert.deepEqual(queueNow(), [6, 2])
  assert.equal(imgs().includes('o2.png'), true)
  press(runBtn())                                                // возврат к 🏠
  await sleep(30)
  assert.deepEqual(queueNow(), [6, 3])
  hold(runBtn())
  await sleep(30)
  assert.equal(runBtn(), undefined)
})

await t('зелёная пауза: нажатие на верхнюю часть (над цифрами) — весь экран зелёный, белые цифры 05:00, без значков; нажатие на зелёный — назад к занятию', async () => {
  await sleep(900)
  hold(byImg('i4.png'))                                         // 🤖
  await sleep(900)                                              // отпускание пальца после долгого нажатия (оно запустило занятие) ещё 0,8 секунды нажатием не считается
  assert.equal(runBtn() !== undefined, true)
  assert.equal(pinkTop() !== undefined, true)                    // верхняя часть розового экрана есть
  assert.equal(pinkTop().props.h < 257, true)                    // и заканчивается выше цифр
  press(pinkTop())
  await sleep(30)
  assert.equal(runBtn(), undefined)
  assert.equal(pinkTop(), undefined)
  const g = greenBtn()
  assert.equal(g !== undefined, true)
  assert.equal(g.props.color, 0xffffff)                          // цифры белые
  assert.equal(g.props.text === '05:00' || g.props.text === '04:59', true)
  assert.equal(queueNow().length, 0)                             // значков очереди нет
  assert.equal(imgs().some((s) => /^o\d\.png$/.test(s)), false)   // и эмодзи под цифрами нет
  press(g)                                                       // вернуться раньше срока
  await sleep(30)
  assert.equal(greenBtn(), undefined)
  assert.equal(runBtn() !== undefined, true)
  assert.deepEqual(queueNow(), [6, 4])                           // 🔄🤖
  hold(runBtn())
  await sleep(30)
  assert.equal(runBtn(), undefined)
})

await t('зелёная пауза: значок очереди на розовом экране — тоже верхняя часть; пять минут прошли — вибрация-возврат: розовый экран сам, занятие с того же места; на телефон за паузу ничего не уходит', async () => {
  await sleep(900)
  const before = phone.got.length
  hold(byImg('i5.png'))                                         // 📖
  await sleep(900)                                              // отпускание пальца после долгого нажатия (оно запустило занятие) ещё 0,8 секунды нажатием не считается
  const icon = queueBtns()[0]                                    // значок 🔄 над цифрами
  press(icon)
  await sleep(30)
  assert.equal(greenBtn() !== undefined, true)
  skew += 5 * 60 * 1000 + 1500                                   // пять минут прошли
  await sleep(1300)
  assert.equal(greenBtn(), undefined)
  assert.equal(runBtn() !== undefined, true)                     // розовый экран вернулся сам
  assert.deepEqual(queueNow(), [6, 5])
  assert.equal(phone.got.slice(before).some((p) => p.t === 'blood' || p.t === 'done' || p.t === 'mlog'), false)   // пауза ничего не отправила
  hold(runBtn())                                                 // долгое нажатие — остановка
  await sleep(30)
  assert.equal(runBtn(), undefined)
})

await t('зелёная пауза: долгое нажатие на зелёный экран — остановка совсем, главный экран; верх розового при паузе 🩸 зелёную не включает', async () => {
  await sleep(900)
  hold(byImg('i4.png'))
  await sleep(900)                                              // отпускание пальца после долгого нажатия (оно запустило занятие) ещё 0,8 секунды нажатием не считается
  press(runBtn())                                                // пауза 🩸
  await sleep(30)
  press(pinkTop())                                               // зелёную поверх паузы 🩸 не включить
  await sleep(30)
  assert.equal(greenBtn(), undefined)
  press(runBtn())                                                // возврат
  await sleep(30)
  press(pinkTop())
  await sleep(30)
  hold(greenBtn())
  await sleep(30)
  assert.equal(greenBtn(), undefined)
  assert.equal(runBtn(), undefined)
  assert.equal(zoneBtn(0) !== undefined, true)                   // главный экран
})

await t('очередь: один ряд и два ряда одного размера 60; верхний ряд стоит на одном месте, второй — под ним; 12 значков помещаются', async () => {
  await sleep(2100)
  hold(zoneBtn(0))                                               // ввод очереди
  await sleep(10)
  for (let k = 0; k < 3; k++) press(byImg('i' + k + '.png'))
  await sleep(10)
  const one = queueBtns()
  assert.equal(one.length, 3)
  const y1 = one[0].props.y
  assert.equal(one.every((w) => w.props.w === 60 && w.props.h === 60 && w.props.y === y1), true)
  for (let k = 0; k < 9; k++) press(byImg('i' + (k % 6) + '.png'))
  await sleep(10)
  const two = queueBtns()
  assert.equal(two.length, 12)
  assert.equal(two.every((w) => w.props.w === 60 && w.props.h === 60), true)   // размер не уменьшился
  assert.equal(two[0].props.y, y1)                                              // верхний ряд — на том же месте
  assert.equal(two[6].props.y, y1 + 64)                                         // второй — ровно под ним (60 + 4)
  assert.equal(two[0].props.y < byImg('i0.png').props.y - 120, true)            // очередь заметно выше кнопок (место баланса занято очередью)
  hold(zoneBtn(0))                                                              // выход из ввода
  await sleep(10)
  hold(zoneBtn(2))                                                              // удалить очередь
  await sleep(10)
  assert.deepEqual(queueNow(), [])
})

await t('ввод очереди: короткие нажатия слева и по центру молчат (🌴 в очередь больше не добавляется); значков 🌴 нет', async () => {
  await sleep(2100)
  hold(zoneBtn(0))                                               // ввод
  await sleep(2100)                                              // отпускание пальца после долгого — не нажатие
  press(zoneBtn(0))
  press(byImg('i2.png'))
  press(zoneBtn(0))
  press(byImg('i0.png'))
  press(zoneBtn(1))
  press(byImg('i1.png'))
  await sleep(20)
  assert.deepEqual(queueNow(), [2, 0, 1])                        // 🩸 🧬 💀: слева и по центру ничего не добавилось
  assert.equal(buttons().some((w) => w.props.text === 'Выкл.'), false)   // экран отдыха во время ввода не открылся
  hold(zoneBtn(0))                                               // выход: очередь становится текущей
  await sleep(20)
  assert.deepEqual(queueNow(), [2, 0, 1])
})

const restRowsAll = () => buttons().filter((w) => w.props.w === 300 && w.props.h === 58).sort((a, b) => a.props.y - b.props.y)
const restOpts = () => restRowsAll().slice(0, 4)             // четыре строки Выкл. / 1 > / 2 > / 3 >
const restStart = () => { const r = restRowsAll(); return r.length > 4 ? r[4] : undefined }   // кнопка «Начало с» — пятая сверху (под строками)
const restTog = (name) => buttons().find((w) => w.props.h === 58 && w.props.text === name)
const restSel = () => restOpts().map((w) => w.props.normal_color === GREEN)   // какая из четырёх строк выбрана
const togOn = (name) => restTog(name).props.normal_color === GREEN

await t('как часто отдыхать: обычное нажатие слева открывает экран Выкл. / 1 > 🌴 / 2 > 🌴 / 3 > 🌴 и кнопки Очереди, Моно; по умолчанию выкл., в очередях включено, в моно выключено; выбор сразу сохраняется; долгое нажатие закрывает', async () => {
  await sleep(2100)
  press(zoneBtn(0))
  await sleep(30)
  assert.equal(zoneBtn(0), undefined)                            // главный экран спрятан
  assert.equal(byImg('i0.png'), undefined)
  const opts = restOpts()
  assert.equal(opts.length, 4)
  assert.equal(opts[0].props.text, 'Выкл.')
  assert.deepEqual(buttons().filter((w) => /^\d >$/.test(w.props.text)).sort((a, b) => a.props.y - b.props.y).map((w) => w.props.text), ['1 >', '2 >', '3 >'])
  assert.equal(imgs().filter((x) => x === 'r7.png').length, 3)   // три значка 🌴 в строках
  assert.equal(imgs().filter((x) => x === 'r2.png').length, 1)   // «Начало с 🩸» (по умолчанию): значок 🩸
  assert.equal(buttons().some((w) => w.props.text === 'Начало с'), true)
  assert.equal(restStart() !== undefined && restStart().props.y > restTog('Очереди').props.y, true)   // кнопка — одна строка под переключателями
  assert.equal(opts[0].props.y < opts[1].props.y && opts[2].props.y < opts[3].props.y, true)   // друг под другом
  assert.equal(restTog('Очереди').props.y > opts[3].props.y, true)                             // переключатели под строками
  assert.equal(restTog('Очереди').props.x < restTog('Моно').props.x, true)
  assert.deepEqual(restSel(), [true, false, false, false])       // по умолчанию — выкл.
  assert.equal(togOn('Очереди'), true)                           // в очередях включено
  assert.equal(togOn('Моно'), false)                             // в моно выключено
  press(restOpts()[1])                                           // 1 > 🌴
  await sleep(20)
  assert.deepEqual(restSel(), [false, true, false, false])
  press(restOpts()[3])                                           // 3 > 🌴
  await sleep(20)
  assert.deepEqual(restSel(), [false, false, false, true])
  press(restOpts()[2])                                           // 2 > 🌴
  await sleep(20)
  assert.deepEqual(restSel(), [false, false, true, false])
  press(restTog('Моно'))
  press(restTog('Очереди'))
  await sleep(20)
  assert.equal(togOn('Моно'), true)
  assert.equal(togOn('Очереди'), false)
  press(restTog('Очереди'))
  press(restTog('Моно'))
  press(restOpts()[1])                                           // оставляем 1 > 🌴, в очередях включено, в моно выключено
  await sleep(20)
  assert.deepEqual(restSel(), [false, true, false, false])
  assert.equal(togOn('Очереди'), true)
  assert.equal(togOn('Моно'), false)
  hold(restOpts()[0])                                            // долгое нажатие закрывает
  await sleep(30)
  assert.equal(zoneBtn(0) !== undefined, true)
  assert.equal(restOpts().length, 0)
  await sleep(900)
  press(zoneBtn(0))                                              // выбор сохранился
  await sleep(30)
  assert.deepEqual(restSel(), [false, true, false, false])
  hold(restOpts()[1])
  await sleep(30)
  assert.equal(zoneBtn(0) !== undefined, true)
})

await t('отдых после каждого занятия: зелёный экран 05:00, над цифрами очередь без выполненного, под цифрами 🌴 (нажатие его не прерывает); потом следующее; после последнего занятия отдыха нет; телефону об отдыхе ничего не уходит', async () => {
  await sleep(2100)
  const before = phone.got.length
  press(zoneBtn(1))                                              // автостарт: 🩸 🧬 💀 (отдых после каждого занятия)
  await sleep(40)
  assert.equal(runBtn() !== undefined, true)                     // сначала занятие
  assert.deepEqual(queueNow(), [2, 0, 1])
  skew += 30 * 60 * 1000 + 1500                                  // 🩸 прошла
  await sleep(1300)
  const g = greenBtn()
  assert.equal(g !== undefined, true)
  assert.equal(/^(05:00|04:5\d)$/.test(g.props.text), true)      // отдых 5 минут (идёт уже секунду-другую: время страницы перемотано)
  assert.deepEqual(imgs().filter((x) => /^o\d/.test(String(x))), ['o7.png'])   // под цифрами — 🌴, занятия нет
  assert.deepEqual(queueNow(), [0, 1])                           // очередь: 🧬 💀
  assert.equal(pinkTop(), undefined)
  await sleep(900)
  press(g)                                                       // зелёный отдых нажатием не прерывается
  await sleep(30)
  assert.equal(greenBtn() !== undefined, true)
  skew += 5 * 60 * 1000 + 1500                                   // отдых прошёл
  await sleep(1300)
  assert.equal(greenBtn(), undefined)
  assert.equal(runBtn() !== undefined, true)                     // пошла 🧬
  assert.equal(imgs().includes('o0.png'), true)
  assert.deepEqual(queueNow(), [0, 1])
  skew += 30 * 60 * 1000 + 1500                                  // 🧬 прошла
  await sleep(1300)
  assert.equal(greenBtn() !== undefined, true)                   // после занятия — отдых
  assert.deepEqual(queueNow(), [1])
  skew += 5 * 60 * 1000 + 1500
  await sleep(1300)
  assert.equal(runBtn() !== undefined, true)                     // пошла 💀 — последняя
  skew += 30 * 60 * 1000 + 1500
  await sleep(1300)
  await sleep(150)
  assert.equal(greenBtn(), undefined)                            // после последней отдыха нет
  assert.equal(runBtn(), undefined)
  assert.equal(zoneBtn(0) !== undefined, true)                   // главный экран, очередь кончилась
  assert.deepEqual(queueNow(), [])
  const got = phone.got.slice(before)
  const ql = got.find((p) => p.t === 'qlog')
  assert.equal(ql !== undefined && ql.q === '🩸🧬💀' && ql.m === '111', true)
  assert.equal(JSON.stringify(got).includes('🌴'), false)        // отдых телефону не уходит
})

await t('отдых в моно: у секундомера периодического отдыха нет (сколько бы он ни шёл); только «Начало с 🌴» — сначала отдых, потом секундомер с 00:00; долгое нажатие — остановка', async () => {
  await sleep(2100)
  press(zoneBtn(0))                                              // как часто отдыхать
  await sleep(30)
  press(restTog('Моно'))                                         // в моно тоже
  await sleep(20)
  hold(restOpts()[0])
  await sleep(2100)
  hold(byImg('i0.png'))                                          // 🧬 долгим нажатием — моно (начало с 🩸)
  await sleep(900)
  assert.equal(runBtn() !== undefined, true)
  skew += 40 * 60 * 1000 + 1500
  await sleep(1300)
  assert.equal(greenBtn(), undefined)                            // отдыха нет, секундомер идёт дальше
  assert.equal(/^40:\d\d$/.test(runBtn().props.text), true)
  hold(runBtn())
  await sleep(40)
  assert.equal(runBtn(), undefined)
  await sleep(2100)
  press(zoneBtn(0))                                              // «Начало с 🌴»
  await sleep(30)
  press(restStart())
  await sleep(20)
  hold(restOpts()[0])
  await sleep(2100)
  hold(byImg('i0.png'))                                          // моно начинается с отдыха
  await sleep(40)
  assert.equal(greenBtn() !== undefined, true)
  assert.equal(imgs().includes('o7.png'), true)
  assert.deepEqual(queueNow(), [6, 0])                           // 🔄 🧬, как на розовом экране
  skew += 5 * 60 * 1000 + 1500
  await sleep(1300)
  assert.equal(greenBtn(), undefined)
  assert.equal(runBtn() !== undefined, true)                     // потом секундомер с 00:00
  assert.equal(/^00:0\d$/.test(runBtn().props.text), true)
  assert.equal(imgs().includes('o0.png'), true)
  hold(runBtn())
  await sleep(40)
  assert.equal(runBtn(), undefined)
  await sleep(2100)
  press(zoneBtn(0))                                              // возвращаем: «Начало с 🩸», выкл., «Моно» выключено
  await sleep(30)
  press(restStart())
  press(restTog('Моно'))
  press(restOpts()[0])
  await sleep(20)
  assert.deepEqual(restSel(), [true, false, false, false])
  assert.equal(togOn('Моно'), false)
  assert.equal(imgs().includes('r2.png'), true)
  hold(restOpts()[0])
  await sleep(30)
  assert.equal(zoneBtn(0) !== undefined, true)
})
await t('начало с 🌴: кнопка «Начало с» переключает 🩸 / 🌴 и сохраняется; при «Начало с 🌴» запуск очереди сразу идёт с отдыха, при «Начало с 🩸» — с занятия', async () => {
  await sleep(2100)
  press(zoneBtn(0))
  await sleep(30)
  assert.equal(imgs().includes('r2.png'), true)                  // сейчас «Начало с 🩸»
  press(restOpts()[1])                                           // 1 > 🌴
  press(restStart())                                             // → «Начало с 🌴»
  await sleep(20)
  assert.equal(imgs().filter((x) => x === 'r7.png').length, 4)   // три в строках и одна в кнопке «Начало с»
  assert.equal(imgs().includes('r2.png'), false)
  hold(restOpts()[0])
  await sleep(1100)
  press(zoneBtn(0))                                              // выбор сохранился
  await sleep(30)
  assert.equal(imgs().filter((x) => x === 'r7.png').length, 4)
  hold(restOpts()[0])
  await sleep(2100)
  hold(zoneBtn(0))                                               // очередь: 🩸 💀
  await sleep(2100)
  press(byImg('i2.png'))
  press(byImg('i1.png'))
  hold(zoneBtn(0))
  await sleep(2100)
  press(zoneBtn(1))                                              // автостарт
  await sleep(40)
  const g = greenBtn()
  assert.equal(g !== undefined, true)                            // сначала отдых
  assert.equal(runBtn(), undefined)
  assert.deepEqual(queueNow(), [2, 1])                           // очередь целиком, ничего не выполнено
  skew += 5 * 60 * 1000 + 1500
  await sleep(1300)
  assert.equal(greenBtn(), undefined)
  assert.equal(runBtn() !== undefined, true)                     // потом занятие
  assert.equal(imgs().includes('o2.png'), true)
  hold(runBtn())
  await sleep(40)
  assert.equal(runBtn(), undefined)
  // «Начало с 🩸»: сразу занятие
  await sleep(2100)
  press(zoneBtn(0))
  await sleep(30)
  press(restStart())
  await sleep(20)
  assert.equal(imgs().includes('r2.png'), true)
  hold(restOpts()[0])
  await sleep(1100)
  press(zoneBtn(1))                                              // очередь 💀 осталась (🩸 была выполнена... ) — запуск
  await sleep(40)
  assert.equal(greenBtn(), undefined)
  assert.equal(runBtn() !== undefined, true)                     // с занятия
  hold(runBtn())
  await sleep(40)
  // возвращаем настройки: выкл.
  await sleep(2100)
  press(zoneBtn(0))
  await sleep(30)
  press(restOpts()[0])
  await sleep(20)
  assert.deepEqual(restSel(), [true, false, false, false])
  hold(restOpts()[0])
  await sleep(30)
  assert.equal(zoneBtn(0) !== undefined, true)
})

await t('❔: короткое нажатие справа во время ввода добавляет ❔ (значок q7); автостарт 🏠 ❔ 📖 ❔: ❔ меняется на занятие только когда до неё дошла очередь, не равное соседям; телефону о ❔ ничего не уходит', async () => {
  const core = await import('../shared/core.js')
  const rolls = [0.5, 0.999]                                       // первая ❔ — середина из 🧬 💀 🩸 (💀), вторая — последняя из них (🩸)
  core.setRandom(() => rolls.shift())
  await sleep(2100)
  hold(zoneBtn(0))                                               // ввод
  await sleep(2100)
  press(byImg('i3.png'))                                         // 🏠
  press(zoneBtn(2))                                              // ❔
  press(byImg('i5.png'))                                         // 📖
  press(zoneBtn(2))                                              // ❔
  press(zoneBtn(1))                                              // по центру по-прежнему молчит
  await sleep(20)
  assert.deepEqual(queueNow(), [3, 7, 5, 7])                     // 🏠 ❔ 📖 ❔ (7 — значок q7.png)
  hold(zoneBtn(0))                                               // выход: очередь становится текущей
  await sleep(20)
  assert.deepEqual(queueNow(), [3, 7, 5, 7])
  await sleep(2100)
  const before = phone.got.length
  press(zoneBtn(1))                                              // автостарт
  await sleep(40)
  assert.equal(runBtn() !== undefined, true)
  assert.equal(imgs().includes('o3.png'), true)                  // идёт 🏠
  assert.deepEqual(queueNow(), [3, 7, 5, 7])                     // пока идёт первая 🏠, очередь выглядит так же
  skew += 30 * 60 * 1000 + 1500                                  // 🏠 прошла: пошла первая ❔
  await sleep(1300)
  assert.equal(imgs().includes('o1.png'), true)                  // выпала 💀 (не 🏠 слева, не 📖 справа, не 🤖)
  assert.deepEqual(queueNow(), [1, 5, 7])                        // 💀 📖 ❔: последняя ❔ ещё ждёт
  skew += 30 * 60 * 1000 + 1500                                  // 💀 прошла: пошла 📖
  await sleep(1300)
  assert.equal(imgs().includes('o5.png'), true)
  assert.deepEqual(queueNow(), [5, 7])
  skew += 30 * 60 * 1000 + 1500                                  // 📖 прошла: пошла последняя ❔ (слева 📖)
  await sleep(1300)
  assert.equal(imgs().includes('o2.png'), true)                  // выпала 🩸
  assert.deepEqual(queueNow(), [2])
  skew += 30 * 60 * 1000 + 1500
  await sleep(1300)
  await sleep(150)
  assert.equal(runBtn(), undefined)
  assert.deepEqual(queueNow(), [])                               // очередь кончилась
  const got = phone.got.slice(before)
  assert.equal(JSON.stringify(got).includes('❔'), false)         // телефону ❔ не уходит нигде
  const ql = got.find((p) => p.t === 'qlog')
  assert.equal(ql !== undefined && ql.q === '🏠💀📖🩸' && ql.m === '1111', true)   // в записи очереди — настоящие занятия
  core.setRandom()
})

const SB = 80                                                      // сторона кнопки выбора длительности на полной высоте страницы

await t('настройка длительности: долгое нажатие по центру очереди открывает экран с тремя эмодзи (малая 🌴, большая 🌴, 🩸), значениями над ними и кнопками 5 10 15 … 60 (12 штук, 4 + 4 + 4); выбор сразу работает; долгое нажатие закрывает', async () => {
  await sleep(2100)
  hold(zoneBtn(1))
  await sleep(900)                                               // отпускание пальца сразу после долгого нажатия выбором не считается
  assert.equal(zoneBtn(0), undefined)                            // главный экран спрятан
  assert.equal(byImg('i0.png'), undefined)
  const nums = buttons().filter((w) => w.props.h === SB).sort((a, b) => a.props.y - b.props.y || a.props.x - b.props.x)
  assert.deepEqual(nums.map((w) => w.props.text), ['5', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55', '60'])
  assert.equal(nums[0].props.y === nums[3].props.y && nums[4].props.y > nums[0].props.y && nums[4].props.y === nums[7].props.y && nums[8].props.y > nums[4].props.y && nums[8].props.y === nums[11].props.y, true)   // три ряда: 4 + 4 + 4
  const vals = () => buttons().filter((w) => w.props.h === 50).sort((a, b) => a.props.x - b.props.x).map((w) => w.props.text)
  assert.deepEqual(vals(), ['5', '30', '30'])                    // над малой 🌴 — отдых 5, над большой 🌴 — длинный отдых 30, над 🩸 — занятие 30
  const palm = byImg('o7s.png')                                  // малая 🌴 (обычный отдых)
  const big = byImg('o7.png')                                    // большая 🌴 (длинный отдых)
  const blood = byImg('o2.png')
  assert.equal(palm.props.x < big.props.x && big.props.x < blood.props.x, true)   // слева направо: малая 🌴, большая 🌴, 🩸
  assert.equal(palm.props.w < big.props.w, true)                 // малая меньше большой
  assert.equal(Math.abs(palm.props.w / big.props.w - 0.7) <= 0.01, true)   // на 30%
  assert.equal(big.props.w, 90)                                  // большая — того же размера, что была у единственной 🌴
  assert.equal(blood.props.w, 90)
  assert.equal(palm.props.y > buttons().find((w) => w.props.h === 50).props.y, true)   // значения выше эмодзи
  assert.equal(big.props.y + 90 <= nums[0].props.y, true)        // кнопки под эмодзи
  const cur = () => buttons().filter((w) => w.props.h === SB && (w.props.normal_color === PINK || w.props.normal_color === GREEN)).map((w) => w.props.text + (w.props.normal_color === PINK ? 'p' : 'g'))
  assert.deepEqual(cur(), ['30p'])                               // выбрана 🩸: 30 розовая
  press(buttons().find((w) => w.props.h === SB && w.props.text === '10'))
  await sleep(20)
  assert.deepEqual(vals(), ['5', '30', '10'])
  assert.deepEqual(cur(), ['10p'])
  press(byImg('o7s.png'))                                        // выбрать малую 🌴
  await sleep(20)
  assert.deepEqual(cur(), ['5g'])                                // у 🌴 зелёная
  press(buttons().find((w) => w.props.h === SB && w.props.text === '20'))
  await sleep(20)
  assert.deepEqual(vals(), ['20', '30', '10'])
  assert.deepEqual(cur(), ['20g'])
  press(byImg('o7.png'))                                         // выбрать большую 🌴
  await sleep(20)
  assert.deepEqual(cur(), ['30g'])
  press(buttons().find((w) => w.props.h === SB && w.props.text === '25'))
  await sleep(20)
  assert.deepEqual(vals(), ['20', '25', '10'])                   // три значения независимы
  assert.deepEqual(cur(), ['25g'])
  hold(buttons().find((w) => w.props.h === SB && w.props.text === '5'))   // долгое нажатие закрывает
  await sleep(30)
  assert.equal(zoneBtn(0) !== undefined, true)
  assert.equal(buttons().filter((w) => w.props.h === SB).length, 0)
  await sleep(1100)                                              // кнопки занятий возвращаются на следующем тике (раз в секунду)
  // отдых 20 минут (занятие 🩸 в моно — секундомер, его длительность на экране не видна)
  hold(byImg('i2.png'))
  await sleep(900)
  assert.equal(/^00:0\d$/.test(runBtn().props.text), true)
  press(pinkTop())                                               // пятиминутная пауза берёт длину отдыха: 20 минут
  await sleep(40)
  assert.equal(['20:00', '19:59'].includes(greenBtn().props.text), true)
  hold(greenBtn())
  await sleep(40)
  assert.equal(runBtn(), undefined)
})

const gRegions = () => buttons().filter((w) => w.props.normal_color === GREEN && w.props.text === '' && w.props.w === 432).sort((a, b) => a.props.y - b.props.y)   // верх и низ зелёного экрана отдыха (на всю ширину)

await t('длинный отдых (большая 🌴): короткое нажатие справа — одноразовый таймер на выбранное время (по умолчанию 30), зелёный экран без очереди сверху, под цифрами 🌴; верх (над цифрами) ставит на паузу, низ (с пальмой) прерывает; пауза держится час', async () => {
  await sleep(2100)
  hold(zoneBtn(1))                                               // настройка длительности
  await sleep(900)
  press(byImg('o7.png'))                                         // большая 🌴
  press(buttons().find((w) => w.props.h === SB && w.props.text === '20'))
  await sleep(20)
  assert.deepEqual(buttons().filter((w) => w.props.h === 50).sort((a, b) => a.props.x - b.props.x).map((w) => w.props.text), ['20', '20', '10'])
  hold(buttons().find((w) => w.props.h === SB && w.props.text === '5'))
  await sleep(1100)
  press(zoneBtn(2))                                              // короткое справа — длинный отдых
  await sleep(40)
  assert.equal(zoneBtn(0), undefined)                            // главный экран спрятан
  let g = greenBtn()
  assert.equal(g !== undefined, true)
  assert.equal(['20:00', '19:59'].includes(g.props.text), true)  // 20 минут, а не 5
  assert.deepEqual(queueNow(), [])                               // над цифрами очереди нет (это не очередь)
  assert.deepEqual(imgs().filter((x) => /^o\d/.test(String(x))), ['o7.png'])   // под цифрами — 🌴
  let reg = gRegions()
  assert.equal(reg.length, 2)                                    // две области: верх и низ
  const gy = g.props.y                                           // верх экрана, высота экрана и середина (там цифры)
  const gm = gy + g.props.h / 2
  assert.equal(reg[0].props.y, gy)                               // верх — от верха экрана и до цифр
  assert.equal(reg[0].props.y + reg[0].props.h <= gm - 40, true)
  assert.equal(reg[1].props.y >= gm + 40 - 1, true)              // низ — от нижнего края цифр и до низа экрана (с пальмой)
  assert.equal(reg[1].props.y + reg[1].props.h, gy + g.props.h)
  assert.equal(reg[0].props.y + reg[0].props.h <= reg[1].props.y, true)   // цифры между ними
  skew += 5 * 60 * 1000                                          // прошло 5 минут
  await sleep(1300)
  assert.equal(/^(15:00|14:5\d)$/.test(greenBtn().props.text), true)
  await sleep(900)
  press(reg[0])                                                  // верх — пауза
  await sleep(40)
  assert.equal(greenBtn(), undefined)                            // таймер закрылся
  assert.equal(zoneBtn(0) !== undefined, true)                   // главный экран
  await sleep(1100)
  hold(byImg('i0.png'))                                         // пока отдых на паузе — другой таймер (🧬)
  await sleep(40)
  assert.equal(runBtn() !== undefined, true)
  hold(runBtn())                                                 // остановили занятие
  await sleep(40)
  await sleep(2100)
  skew += 30 * 60 * 1000                                         // прошло полчаса (меньше часа)
  press(zoneBtn(2))                                              // вернулись в длинный отдых
  await sleep(40)
  g = greenBtn()
  assert.equal(g !== undefined, true)
  assert.equal(/^(15:00|14:5\d)$/.test(g.props.text), true)      // продолжается с того же места: осталось 15 минут
  await sleep(900)
  reg = gRegions()
  press(reg[1])                                                  // низ (пальма) — прервать досрочно
  await sleep(40)
  assert.equal(greenBtn(), undefined)                            // конец, главный экран
  assert.equal(zoneBtn(0) !== undefined, true)
  await sleep(1100)
  press(zoneBtn(2))                                              // прерванный отдых не продолжается: заново, 20 минут
  await sleep(40)
  assert.equal(['20:00', '19:59'].includes(greenBtn().props.text), true)
  await sleep(900)
  press(gRegions()[0])                                           // пауза
  await sleep(40)
  assert.equal(greenBtn(), undefined)
  skew += 61 * 60 * 1000                                         // простоял на паузе больше часа
  await sleep(1100)
  press(zoneBtn(2))
  await sleep(40)
  assert.equal(['20:00', '19:59'].includes(greenBtn().props.text), true)   // начался с самого начала
  skew += 20 * 60 * 1000 + 1500                                  // дошёл до конца сам
  await sleep(1300)
  await sleep(100)
  assert.equal(greenBtn(), undefined)                            // одноразовый: закончился — главный экран
  assert.equal(zoneBtn(0) !== undefined, true)
  assert.deepEqual(phone.got.filter((p) => JSON.stringify(p).includes('🌴')), [])   // телефону ничего
})

await t('досрочный конец отдыха в очереди: нажатие на низ зелёного экрана (с пальмой) сразу запускает следующее занятие; верх обычного отдыха ничего не делает', async () => {
  await sleep(2100)
  press(zoneBtn(0))                                              // как часто отдыхать: после каждого занятия
  await sleep(30)
  press(restOpts()[1])
  await sleep(20)
  hold(restOpts()[0])
  await sleep(2100)
  hold(zoneBtn(0))                                               // очередь: 🩸 🧬 💀
  await sleep(2100)
  press(byImg('i2.png'))
  press(byImg('i0.png'))
  press(byImg('i1.png'))
  hold(zoneBtn(0))
  await sleep(2100)
  press(zoneBtn(1))                                              // автостарт
  await sleep(40)
  skew += 10 * 60 * 1000 + 1500                                  // 🩸 (10 минут) прошла
  await sleep(1300)
  assert.equal(greenBtn() !== undefined, true)                   // отдых
  assert.deepEqual(queueNow(), [0, 1])
  const reg = gRegions()
  assert.equal(reg.length, 1)                                    // у обычного отдыха только низ: верхней области (паузы) нет
  await sleep(900)
  press(reg[0])                                                  // нажали на пальму — отдых прерван
  await sleep(40)
  assert.equal(greenBtn(), undefined)
  assert.equal(runBtn() !== undefined, true)                     // пошла 🧬 сразу
  assert.equal(imgs().includes('o0.png'), true)
  assert.deepEqual(queueNow(), [0, 1])
  hold(runBtn())                                                 // остановка совсем (очередь остаётся)
  await sleep(40)
  // возвращаем: отдых выкл.; длительности 30 / 5
  await sleep(2100)
  press(zoneBtn(0))
  await sleep(30)
  press(restOpts()[0])
  await sleep(20)
  hold(restOpts()[0])
  await sleep(2100)
  hold(zoneBtn(1))
  await sleep(900)
  press(byImg('o7s.png'))
  press(buttons().find((w) => w.props.h === SB && w.props.text === '5'))
  press(byImg('o7.png'))
  press(buttons().find((w) => w.props.h === SB && w.props.text === '30'))
  press(byImg('o2.png'))
  press(buttons().find((w) => w.props.h === SB && w.props.text === '30'))
  await sleep(20)
  assert.deepEqual(buttons().filter((w) => w.props.h === 50).sort((a, b) => a.props.x - b.props.x).map((w) => w.props.text), ['5', '30', '30'])
  hold(byImg('o2.png'))
  await sleep(30)
  assert.equal(zoneBtn(0) !== undefined, true)
})

await t('настройка длительности: не открывается во время ввода очереди; выбор сохраняется на следующий запуск страницы; возвращаем 30 и 5', async () => {
  await sleep(2100)
  hold(zoneBtn(0))                                               // ввод очереди
  await sleep(2100)
  hold(zoneBtn(1))
  await sleep(30)
  assert.equal(buttons().filter((w) => w.props.h === SB).length, 0)   // настройка не открылась
  hold(zoneBtn(0))                                               // выход
  await sleep(2100)
  hold(zoneBtn(1))                                               // открыть и вернуть 30 / 5
  await sleep(900)
  press(byImg('o7s.png'))
  press(buttons().find((w) => w.props.h === SB && w.props.text === '5'))
  await sleep(20)
  press(byImg('o7.png'))
  press(buttons().find((w) => w.props.h === SB && w.props.text === '30'))
  press(byImg('o2.png'))
  press(buttons().find((w) => w.props.h === SB && w.props.text === '30'))
  await sleep(20)
  assert.deepEqual(buttons().filter((w) => w.props.h === 50).sort((a, b) => a.props.x - b.props.x).map((w) => w.props.text), ['5', '30', '30'])
  hold(byImg('o2.png'))
  await sleep(30)
  assert.equal(zoneBtn(0) !== undefined, true)
})

page.onDestroy()
console.log('\nВсе проверки страницы пройдены: ' + n)
process.exit(0)
