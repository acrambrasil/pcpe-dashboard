const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o, hidden: undefined })),
    quiet: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o, hidden: undefined })),
    round: (icon, label, action, args, o) => Button({ action, args, hidden: o?.hidden }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o, hidden: undefined })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

// A marca do app: off-white, tinta preta, verde-limão.
const P = (light, dark) => ({ light, dark });
const LIME = "#E2F95C", DARK = "#121212", INK = P("#121212", "#F4F4F5");
const { t, second, root, well, gray } = system({ ground: P("#F6F7F1", "#18181B"), well: P("#E3E5DA", "#2F2F33"), ink: INK, gray: P("#121212B3", "#F4F4F5B3"), accent: INK });
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const INICIO = dayAt(2026, 10, 7), PROVA = dayAt(2027, 3, 7);
const MARCOS = [["Simulado geral 3", dayAt(2027, 1, 31)], ["Prova PCPE", PROVA]];
const dias = n => (n === 0 ? "Hoje" : n === 1 ? "1 dia" : n + " dias");
const curto = (d, loc) => sayDay(d, "pt-BR", { day: "numeric", month: "short" }).replace(".", "");

// O bloco verde-limão segura o número de dias, como o botão principal do app.
const bloco = (label, value, font, o = {}) => ZStack({ align: "leading", ...o }, RoundedRectangle({ radius: 16, fill: LIME }),
  VStack({ align: "leading", spacing: 2, padding: { horizontal: 12 } }, t(label, 15, "regular", { color: "#121212B3" }), t(value, font, "bold", { color: DARK, contentTransition: "numericText", accentable: true, minScale: 0.7 })));
// A pista: da largada (07/10) à prova, preenchida até hoje, com uma bandeira em cada marco.
const pista = (hoje, w) => { const share = d => Math.max(0, Math.min(1, (d - INICIO) / (PROVA - INICIO)));
  return ZStack({ align: "leading", width: w, height: 20 }, Capsule({ fill: { color: INK, opacity: 0.15 }, width: w, height: 8 }), Capsule({ fill: INK, width: Math.max(8, w * share(hoje)), height: 8 }),
    MARCOS.map(([n, d]) => Circle({ fill: d === PROVA ? LIME : INK, width: 14, height: 14, offset: { x: Math.min(w - 14, w * share(d) - 7) }, border: { color: INK, width: 2 }, clip: "circle" }))); };
const passou = hoje => Math.max(0, Math.min(PROVA - INICIO, hoje - INICIO));

widget = {
  layout: 2,
  initialState: {}, refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, hoje = dayOf(ctx.now, ctx.timeZone), falta = PROVA - hoje, fim = falta < 0;
    const proximo = MARCOS.find(([, d]) => d >= hoje), semanas = Math.floor(Math.max(0, falta) / 7);
    const valor = fim ? "Prova feita" : dias(falta), label = fim ? "PCPE, " + curto(PROVA) : "Até a prova PCPE";
    const linha = fim ? "Prova em " + curto(PROVA) : proximo && proximo[1] !== PROVA ? proximo[0] + ": " + dias(proximo[1] - hoje).toLowerCase() : "Prova em " + curto(PROVA);
    if (f === "small") return VStack({ ...root, align: "leading", spacing: 8 },
      bloco(fim ? "PCPE" : "Até a prova", valor, fim ? 20 : 28, { height: 64, maxWidth: "infinity", margin: { horizontal: -4, top: -4 } }),
      Spacer({ minLength: 0 }), pista(hoje, W - 40), second(fim ? "Boa sorte!" : "Prova em 7/3", 13, LEFT));
    if (f === "medium") return HStack({ ...root, spacing: 16 },
      bloco(fim ? label : "Até a prova", valor, fim ? 20 : 34, { width: 160, maxHeight: "infinity", margin: { vertical: -4, leading: -4 } }),
      VStack({ align: "leading", spacing: 6, ...FULL }, second(fim ? "Concluída" : "Faltam " + semanas + " sem.", 13, { minScale: 0.9 }), Spacer({ minLength: 0 }), pista(hoje, W - 40 - 176), Spacer({ minLength: 0 }), t(linha, 13, "semibold", { lineLimit: 2, ...LEFT })));
    // Large e extraLarge: o bloco, depois os dias de preparação como pontos (1 por dia, por semana), depois os marcos.
    const xl = f === "extraLarge", total = PROVA - INICIO + 1, cols = Math.ceil(total / 7), dw = W - 40;
    const pontos = Array.from({ length: cols * 7 }, (_, i) => (i >= total ? null : INICIO + i < hoje ? 1 : INICIO + i === PROVA ? 0.45 : 0));
    const dh = Math.min(84, (dw / cols) * 7);
    const marcoRow = ([n, d]) => { const k = d - hoje;
      return HStack({ spacing: 12, height: 40 }, t(curto(d), 15, "bold", { color: d === PROVA ? DARK : INK, background: d === PROVA ? LIME : well, cornerRadius: 10, width: 88, height: 32 }),
        t(n, 15, "semibold", LEFT), t(k < 0 ? "Feito" : dias(k), 15, "regular", { color: gray, fixedSize: true })); };
    const extra = xl ? [HStack({ spacing: 8, height: 64 }, [["Estudados", passou(hoje)], ["Semanas", semanas], ["Plano", total - 1]].map(([l, v]) =>
      VStack({ align: "leading", spacing: 2, ...LEFT, padding: 12, background: well, cornerRadius: 16 }, second(l, 13, { minScale: 0.85 }), t(v, 15, "bold"))))] : [];
    if (f === "extraWide") { const cw = (W - 40 - 32) / 2, ch = Math.min(150, (cw / cols) * 7);
      return HStack({ ...root, spacing: 32, align: "top" },
        VStack({ align: "leading", spacing: 12, ...FULL }, bloco(label, valor, fim ? 28 : 48, { ...FULL, margin: { leading: -4, vertical: -4 } })),
        VStack({ align: "leading", spacing: 12, ...FULL }, second("Da largada, 7 de out., à prova: " + passou(hoje) + " de " + (total - 1) + " dias", 13, { minScale: 0.9 }),
          Dots({ data: pontos, rows: 7, gap: 0.3, color: INK, today: hoje - INICIO >= 0 && hoje <= PROVA ? hoje - INICIO : undefined, width: cw, height: ch, label: passou(hoje) + " dias de estudo passados" }), Spacer({ minLength: 0 }), VStack({ spacing: 0 }, MARCOS.map(marcoRow)),
          HStack({ spacing: 8, height: 64 }, [["Estudados", passou(hoje)], ["Semanas", semanas], ["Plano", total - 1]].map(([l, v]) => VStack({ align: "leading", spacing: 2, ...LEFT, padding: 12, background: well, cornerRadius: 16 }, second(l, 13, { minScale: 0.85 }), t(v, 15, "bold")))))); }
    return VStack({ ...root, align: "leading", spacing: 12 },
      bloco(label, valor, fim ? 28 : 48, { height: xl ? 150 : 88, maxWidth: "infinity", margin: { horizontal: -4, top: -4 } }),
      second("Da largada, 7 de out., à prova: " + passou(hoje) + " de " + (total - 1) + " dias", 13, { minScale: 0.9 }),
      Dots({ data: pontos, rows: 7, gap: 0.3, color: INK, today: hoje - INICIO >= 0 && hoje <= PROVA ? hoje - INICIO : undefined, width: dw, height: dh, label: passou(hoje) + " dias de estudo passados" }),
      ...extra, Spacer({ minLength: 0 }), VStack({ spacing: 0 }, MARCOS.map(marcoRow)));
  },
  lockScreen: {
    circular: ctx => { const k = Math.max(0, PROVA - dayOf(ctx.now, ctx.timeZone)); return VStack({ spacing: 0 }, Text(String(k), { font: 20, weight: "bold", lineLimit: 1, minScale: 0.6 }), Text("dias", { font: 13, color: "secondary" })); },
    rectangular: ctx => { const hoje = dayOf(ctx.now, ctx.timeZone), k = PROVA - hoje;
      return VStack({ align: "leading", spacing: 0, ...LEFT }, Text("Prova PCPE", { font: 15, weight: "semibold" }), Text(k < 0 ? "Prova feita" : dias(k), { font: 15, lineLimit: 1, minScale: 0.6 }),
        Progress({ value: passou(hoje), total: PROVA - INICIO })); },
    inline: ctx => { const k = PROVA - dayOf(ctx.now, ctx.timeZone); return Text(k < 0 ? "Prova PCPE feita" : "Prova PCPE: " + dias(k).toLowerCase()); },
  },
  extraWide: ctx => widget.render(ctx),
};
