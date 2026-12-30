// So hai lần nghe độc lập của cùng một câu: con số, tên thuốc, câu bịa, câu nghe thiếu.
// Lấy các con số trong lời nói để so hai lần nghe. "39 độ 2" và "39,2" là một, "14 ký rưỡi" và "14,5" là một.
const VI = { không: 0, một: 1, mốt: 1, hai: 2, ba: 3, bốn: 4, tư: 4, năm: 5, lăm: 5, nhăm: 5, sáu: 6, bảy: 7, bẩy: 7, tám: 8, chín: 9 };
const EN = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
// Số viết bằng chữ đổi ra chữ số, chỉ từ mười trở lên: "hai trăm mười lăm" thành 215, "two hundred and ten" thành 210.
function spelled(s) {
    const v = Object.keys(VI).join("|"), e = Object.keys(EN).join("|"), L = "(?<![\\p{L}\\p{M}])", R = "(?![\\p{L}\\p{M}])";
    return s
        .replace(new RegExp(`${L}(?:(${v}) trăm(?: (?:linh|lẻ) (${v})${R})?)?(?: ?(?:(mười)|(${v}) mươi)(?: (${v})${R})?)?${R}`, "gu"), (m, h, z, ten, t, u) => m.trim() ? `${m.startsWith(" ") ? " " : ""}${(VI[h] ?? 0) * 100 + (VI[z] ?? 0) + (ten ? 10 : (VI[t] ?? 0) * 10) + (VI[u] ?? 0)}` : m)
        .replace(new RegExp(`\\b(?:(${e}) hundred(?: and)?)?(?:(?:^|\\s|\\b)(ten|eleven|twelve|\\w+teen|${Object.keys(EN).filter((k) => EN[k] >= 20).join("|")})(?:[- ](one|two|three|four|five|six|seven|eight|nine))?)?\\b`, "g"), (m, h, t, u) => (h || (t && EN[t])) ? `${/^\s/.test(m) ? " " : ""}${(EN[h] ?? 0) * 100 + (EN[t] ?? 0) + (EN[u] ?? 0)}` : m);
}
export function numbers(s) {
    const x = spelled(s.normalize("NFC").toLowerCase()).replace(/(\d)\s?(?:độ|°)\s?(\d)(?!\d)/g, "$1.$2").replace(/(\d)( \p{L}+)? rưỡi/gu, "$1.5").replace(/(\d),(?=\d)/g, "$1.").replace(/(\d) (?:phẩy|point) (?=\d)/g, "$1.");
    return (x.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
}
export function agree(a, b) {
    const same = (x, y) => x.length === y.length && x.every((v, i) => v === y[i]);
    if (a.length === b.length)
        return same(a, b);
    const big = (x) => x.filter((v) => v >= 10 || v % 1); // số nhỏ có khi được viết bằng chữ
    return same(big(a), big(b));
}
export const HAS_NUM = /\d|trăm|mươi|mười|phẩy|rưỡi|hundred|teen\b|ty\b|point/i;
const NOSPACE = /[\u0E00-\u0EFF\u1780-\u17FF\u3040-\u30FF\u3400-\u9FFF]/; // tiếng Trung, Nhật, Thái, Lào, Khmer: so từng chữ
const words = (s) => {
    const x = s.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N} ]/gu, " ");
    return (NOSPACE.test(x) ? [...x] : x.split(/\s+/)).filter((w) => w.trim());
};
// Không có lời nào: "??", để trống, hoặc chỉ có mốc giờ kiểu "??00:00:02" mà mô hình viết ra khi nghe tiếng ồn.
export const NOTHING = (s) => /^\s*\?\?/.test(s) || !words(s.replace(/\d{1,2}(:\d{2})+([.,]\d+)?/g, " ")).length;
// Phần từ trùng nhau theo thứ tự, tính trên câu ngắn hơn: 1 là khớp hết, gần 0 là hai câu khác hẳn.
export function alike(a, b) {
    const x = words(a), y = words(b);
    let p = new Array(y.length + 1).fill(0);
    for (const u of x) {
        const c = [0];
        y.forEach((v, j) => c.push(u === v ? p[j] + 1 : Math.max(p[j + 1], c[j])));
        p = c;
    }
    return p[y.length] / Math.max(1, Math.min(x.length, y.length));
}
export const cutShort = (a, b) => { const x = words(a).length, y = words(b).length; return y >= 6 && x < y * 0.7; };
const plain = (s) => s.toLowerCase().replace(/đ/g, "d").normalize("NFD").replace(/\p{M}/gu, "");
const VN = /^(ngh|ng|nh|ch|gh|gi|kh|ph|qu|th|tr|[bcdghklmnpqrstvx])?[aeiouy]{1,3}(ch|ng|nh|[cmnpt])?$/;
const DRUG = /(cill?in|mycin|micin|oxacin|^cef\w+|^sulf\w+|azole|idine|olol|pril|sartan|statin|mab|vir|semide|thiazide|sone|solone|sonide|xone|profen|phen|cetamol|butamol|oresol|terol|tropium|lukast|caine|zepam|zolam|barbital|toin|azine|amine|epine|racetam|parin|formin|setron|peridone|cyclin|penem|bactam|epinephrine|adrenaline|insulin|aspirin|codeine|morphine|tylenol|augmentin|ventolin|motrin|advil|zyrtec|benadryl)$/;
const UNIT = /^(mi[lc]+i?|micro|mini|kilo|centi|deci)?(gram+e?s?|gam|lit|lit(er|re)s?|met|met(er|re)s?|calo)$/;
// Từ trông như tên thuốc: từ không phải âm tiết tiếng Việt, hoặc có đuôi tên thuốc.
export function drugs(s, lang) {
    return words(s).map(plain).filter((w) => w.length >= 5 && /^[a-z]+$/.test(w) && !UNIT.test(w) && (lang === "vi" ? !VN.test(w) : DRUG.test(w)));
}
// Số chữ khác nhau giữa hai từ; với part, tìm đoạn giống nhất trong cả câu, kể cả khi bị viết tách ra ("pa ra xê ta mon").
function near(w, text, part) {
    let p = Array.from({ length: text.length + 1 }, (_, j) => (part ? 0 : j));
    for (let i = 1; i <= w.length; i++) {
        const c = [i];
        for (let j = 1; j <= text.length; j++)
            c.push(Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (w[i - 1] === text[j - 1] ? 0 : 1)));
        p = c;
    }
    return part ? Math.min(...p) : p[text.length];
}
const spell = (w) => w.replace(/ph/g, "f").replace(/y/g, "i").replace(/(.)\1/g, "$1").replace(/e$/, ""); // cefixim = cefixime, amoxicilin = amoxicillin
export function oddDrug(src, other, lang) {
    const said = drugs(src, lang), heard = drugs(other, lang), flat = (t) => plain(t).replace(/[^a-z]/g, "");
    const far = (w, t) => near(w, flat(t), true), loose = (w) => Math.max(1, Math.floor(w.length * 0.34));
    const real = heard.filter((w) => DRUG.test(w)), sure = real.length >= said.filter((w) => DRUG.test(w)).length;
    // Cả hai bên đều nghe ra tên thuốc viết đúng thì hai tên phải trùng nhau: amoxicillin và ampicillin rất gần nhau nhưng là hai thuốc.
    const bad = said.find((w) => far(w, other) > 1 && (DRUG.test(w) && sure ? real.every((o) => near(spell(w), spell(o), false) > 1) : far(w, other) > loose(w)));
    if (bad)
        return [bad, (real.length ? real : heard).find((w) => !said.includes(w)) ?? ""];
    const lost = real.find((w) => far(w, src) > loose(w)); // bên kia nghe ra một thuốc mà bản dịch không có
    return lost ? [lost, ""] : null;
}

// ---------- so bản dịch với lần nghe thứ hai (khác ngôn ngữ) ----------
const GOI = [[/\bacetaminophen\b/gi, "paracetamol"], [/\balbuterol\b/gi, "salbutamol"], [/\bepinephrine?\b/gi, "adrenaline"], [/\bnorepinephrine?\b/gi, "noradrenaline"]]; // hai tên của cùng một thuốc
const cung = (s) => GOI.reduce((x, [a, b]) => x.replace(a, b), s);
const THUONG = new Set(["examine", "reexamine", "april", "magazine", "famine", "cholesterol"]); // từ thường có đuôi giống tên thuốc
export const thuoc = (s) => words(cung(s)).map(plain).filter((w) => w.length >= 5 && DRUG.test(w) && !THUONG.has(w));
const CHU = {
    ...EN, ...VI, once: 1, twice: 2, thrice: 3, first: 1, second: 2, third: 3, fourth: 4, fifth: 5, couple: 2, both: 2, đôi: 2, cả: 2, nhất: 1, nhì: 2, week: 7, weekly: 7, tuần: 7,
    january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
};
// Bỏ số dính liền chữ (SpO2, B12) và dấu ngăn hàng nghìn (1,000 hay 1.000).
const gon = (s) => spelled(s.normalize("NFC").toLowerCase().replace(/(\d{1,2}):00(?!\d)/g, "$1 ").replace(/\p{L}+-?\d+/gu, " ")).replace(/(\d\s?(?:độ|°))\s?(\d) (?=(?:ngày|lần|tuổi|tháng|hôm|giờ|tiếng)(?! hôm))/gu, "$1, $2 ").replace(/(?<![\d.,])([1-9]\d{0,2})[.,](\d{3})(?![.,]?\d)/g, "$1$2").replace(/(\d)\s?(?:độ|°)\s(một|mốt|hai|ba|bốn|tư|năm|lăm|sáu|bảy|tám|chín)(?![\p{L}\p{M}])(?! (?:ngày|lần|tuổi|tháng|hôm|giờ|tiếng))/giu, (_, d, w) => `${d}.${VI[w.toLowerCase()]}`).replace(/(\d) (?:\p{L}+ )?and a half/giu, "$1.5");
// Mọi con số có thể đã được nói trong câu, kể cả viết bằng chữ.
function coThe(s) {
    const x = new Set([1, ...numbers(s)]);
    for (const w of words(s)) { if (w in CHU) x.add(CHU[w]); if (/^(nửa|rưỡi|half)$/.test(w)) [.5, 30, 6].forEach((v) => x.add(v)); }
    for (const [, a] of s.matchAll(/(\d{1,2})\s?(?:giờ|h\b|:\d\d)/giu)) if (+a > 12) x.add(a - 12); // 15 giờ là 3 PM
    for (const [, a] of s.matchAll(/(\d{1,2})(?::\d\d)?\s?(?:p\.?m\b|giờ (?:chiều|tối))/giu)) if (+a < 12) x.add(+a + 12);
    return x;
}
// out: bản dịch tới lúc này, tai: lời của lần nghe thứ hai, het: bản dịch đã ra hết.
export function lech(out, tai, from, to, het) {
    const o = gon(het ? out : out.replace(/[\d.,]+\s*$/, "")), t = gon(tai), O = numbers(o), T = numbers(t), okT = coThe(t), okO = coThe(o);
    const quen = (l) => l === "vi" || l === "en", bo = (v, l) => v < 10 && v % 1 === 0 && !quen(l); // ngôn ngữ khác: số nhỏ có khi viết bằng chữ
    const la = O.find((v) => !okT.has(v) && !bo(v, from));
    if (la !== undefined) return { v: [T.filter((v) => !O.includes(v)).slice(0, 1), [la]] };
    if (het) { const mat = T.find((v) => !okO.has(v) && !bo(v, to)); if (mat !== undefined) return { v: [[mat], []] }; }
    const flat = (s) => plain(cung(s)).replace(/[^a-z]/g, ""), D = thuoc(out), H = thuoc(tai);
    const la2 = (w, ds, s) => near(w, flat(s), true) > (ds.length ? 1 : Math.max(1, Math.floor(w.length * .34))) && !ds.some((v) => near(spell(w), spell(v), false) <= 1);
    const x = D.find((w) => la2(w, H, tai)); if (x) return { ten: true, v: [H.find((w) => !D.includes(w)) ?? x, H.length ? x : ""] };
    if (het) { const y = H.find((w) => la2(w, D, out)); if (y) return { ten: true, v: [y, D.find((w) => !H.includes(w)) ?? ""] }; }
    return null;
}

// Lần nghe thứ hai có khi bỏ sót mấy chữ cuối câu. Trả về phần đuôi có trong lời của phiên dịch mà lần hai không có, hoặc "".
export function sot(src, tai) {
    const g = (s) => s.trim().split(/\s+/).filter(Boolean), k = (w) => plain(w.toLowerCase()).replace(/[^\p{L}\d]/gu, "");
    const a = g(src), b = g(tai), z = k(b.at(-1) ?? "");
    if (b.length < 3 || !z || a.length <= b.length) return "";
    for (let i = Math.min(a.length - 1, b.length + 2); i >= Math.max(1, b.length - 4); i--) if (k(a[i]) === z) return i < a.length - 1 && a.length - 1 - i <= 6 && alike(a.slice(0, i + 1).join(" "), tai) >= .7 ? a.slice(i + 1).join(" ") : "";
    return "";
}

// Hai bên nghe cùng một thứ tiếng có ra cùng một câu không? Bỏ qua khác biệt về cách viết số và đơn vị.
const DON_VI = [[/milli?lit(?:er|re)s?|mi ?li ?lít|mililit/gu, "ml"], [/milligrams?|mi ?li ?gam/gu, "mg"], [/kilograms?|kilos?|k[ií] ?lô(?: ?gam)?|cân(?= nặng)|(?<= )k[ýí](?= )/gu, "kg"], [/phần trăm|percent|%/gu, " "]];
const chuan = (s) => words(DON_VI.reduce((x, [a, b]) => x.replace(a, b), spelled(s.normalize("NFC").toLowerCase()).replace(/(\d)[,.](?=\d)/g, "$1 ").replace(/(\d)(?=\p{L})/gu, "$1 "))).map((w) => String(VI[w] ?? EN[w] ?? w));
const chung = (a, b) => { let p = new Array(b.length + 1).fill(0); for (const u of a) { const c = [0]; b.forEach((v, j) => c.push(u === v ? p[j] + 1 : Math.max(p[j + 1], c[j]))); p = c; } return p[b.length]; };
export function khac(src, tai, het) {
    const d = sot(src, tai), a = chuan(d ? src.trim().slice(0, -d.length) : src), b = chuan(tai);
    if (!het) a.pop(); // chữ cuối có khi mới về một nửa
    if (a.length < 4) return false;
    const m = a.length - chung(a, b.slice(0, a.length + 1)), r = m / a.length;
    return (m >= 2 && r > .1) || r > .25 || (!!het && b.length - chung(a, b) >= 3);
}
