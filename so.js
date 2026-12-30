// So hai lần nghe độc lập của cùng một câu: con số, tên thuốc, câu bịa, câu nghe thiếu.
// Lấy các con số trong lời nói để so hai lần nghe. "39 độ 2" và "39,2" là một, "14 ký rưỡi" và "14,5" là một.
const VI = { không: 0, một: 1, mốt: 1, hai: 2, ba: 3, bốn: 4, tư: 4, năm: 5, lăm: 5, nhăm: 5, sáu: 6, bảy: 7, bẩy: 7, tám: 8, chín: 9 };
const EN = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
// Số viết bằng chữ đổi ra chữ số, chỉ từ mười trở lên: "hai trăm mười lăm" thành 215, "two hundred and ten" thành 210.
function spelled(s) {
    const v = Object.keys(VI).join("|"), e = Object.keys(EN).join("|"), L = "(?<![\\p{L}\\p{M}])", R = "(?![\\p{L}\\p{M}])";
    return s
        .replace(new RegExp(`${L}(?:(${v}) trăm(?: (?:linh|lẻ) (${v})${R})?)?(?: ?(?:(mười)|(${v}) mươi)(?: (${v})${R})?)?${R}`, "gu"), (m, h, z, ten, t, u) => m.trim() ? `${m.startsWith(" ") ? " " : ""}${(VI[h] ?? 0) * 100 + (VI[z] ?? 0) + (ten ? 10 : (VI[t] ?? 0) * 10) + (VI[u] ?? 0)}` : m)
        .replace(new RegExp(`\\b(?:(${e}) hundred(?: and)?)?(?:(?:^|\\s|\\b)(ten|eleven|twelve|\\w+teen|${Object.keys(EN).filter((k) => EN[k] >= 20).join("|")})(?:[- ](one|two|three|four|five|six|seven|eight|nine))?)?\\b`, "g"), (m, h, t, u) => (h || (t && EN[t])) ? `${(EN[h] ?? 0) * 100 + (EN[t] ?? 0) + (EN[u] ?? 0)}` : m);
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
const DRUG = /(cill?in|mycin|micin|oxacin|^cef\w+|^sulf\w+|azole|idine|olol|pril|sartan|statin|mab|vir|semide|thiazide|sone|solone|sonide|xone|profen|phen|cetamol|terol|tropium|lukast|caine|zepam|zolam|barbital|toin|azine|amine|epine|racetam|parin|formin|setron|peridone|cyclin|penem|bactam|epinephrine|adrenaline|insulin|aspirin|codeine|morphine|tylenol|augmentin|ventolin|motrin|advil|zyrtec|benadryl)$/;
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
