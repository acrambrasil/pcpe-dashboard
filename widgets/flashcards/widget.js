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
const dayKey = (ms, tz) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(ms));
const hourOf = (ms, tz) => Number(new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", hourCycle: "h23" }).format(new Date(ms)));
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

// A marca do app: preto, verde-limão e off-white. Meta: 2 sessões de 75 cartas por dia (50 revisões + 25 novas).
const LIME = "#E2F95C", DARK = "#121212", SOFT = "#F4F4F5", P = (light, dark) => ({ light, dark }), POR = 75, META = 150;
const APP = "https://claude.ai/artifact/UNEEVmPUT6wycPF1VMdnmv#app";
const { t, second, root, gray, muted } = system({ ground: P("#121212", "#121212"), well: P("#26272B", "#26272B"), ink: P(SOFT, SOFT), gray: P("#F4F4F5B3", "#F4F4F5B3"), muted: P("#F4F4F58C", "#F4F4F58C"), accent: LIME });
const LEFT = { maxWidth: "infinity", frameAlign: "leading" }, NOME = { m: "Manhã", n: "Noite" };
const dia = (ctx, k = 0) => ctx.state.log[dayKey(ctx.now - k * 86400000, ctx.timeZone)] || {};
const cartas = (ctx, k = 0) => { const d = dia(ctx, k); return (d.m ? POR : 0) + (d.n ? POR : 0); };
const turno = ctx => (hourOf(ctx.now, ctx.timeZone) < 14 ? "m" : "n");
const seq = ctx => { let n = cartas(ctx) >= META ? 1 : 0; for (let k = 1; k < 400 && cartas(ctx, k) >= META; k++) n++; return n; };

// O anel verde-limão: cartas do dia sobre a meta de 150.
const anel = (ctx, d, font) => { const n = cartas(ctx), lw = Math.round(d * 0.12);
  return ZStack({ width: d, height: d, label: n + " de " + META + " cartas hoje" }, Circle({ stroke: { color: LIME, opacity: 0.35 }, lineWidth: lw, width: d, height: d }),
    n ? Circle({ trim: [0, n / META], stroke: LIME, lineWidth: lw, lineCap: "round", rotation: -90, width: d, height: d }) : Circle({ fill: LIME, width: lw, height: lw, offset: { y: -(d - lw) / 2 } }),
    t(String(n), font, "bold", { color: LIME, contentTransition: "numericText", accentable: true, width: d - 3 * lw, minScale: 0.6, textAlign: "center" })); };
const sessao = (ctx, s, h) => { const on = !!dia(ctx)[s];
  return Toggle({ isOn: on, style: "check", action: "marcar", args: { s }, tint: LIME, height: h, maxWidth: "infinity", frameAlign: "leading" },
    t(NOME[s], 15, "semibold")); };
const abrir = (h = 32) => Link(APP, HStack({ spacing: 6, height: h, padding: { horizontal: 12 }, border: { color: { color: SOFT, opacity: 0.25 }, width: 1 }, clip: "capsule" },
  Icon("cards", { font: 17, color: SOFT }), t("Abrir flashcards", 15, "semibold", { padding: { trailing: 4 } })));
// A semana: 1 barra por dia, cheia com as 2 sessões.
const semana = (ctx, h) => HStack({ spacing: 0, maxWidth: "infinity" }, [6, 5, 4, 3, 2, 1, 0].map(k => { const n = cartas(ctx, k), nome = new Intl.DateTimeFormat("pt-BR", { timeZone: ctx.timeZone, weekday: "narrow" }).format(new Date(ctx.now - k * 86400000));
  return VStack({ spacing: 4, maxWidth: "infinity" }, ZStack({ align: "bottom", width: 14, height: h, label: nome + ", " + n + " cartas" },
      Capsule({ fill: n ? (k ? SOFT : LIME) : { color: SOFT, opacity: 0.25 }, width: 14, height: Math.max(14, h * n / META) })),
    t(nome, 13, k ? "regular" : "semibold", { color: k ? gray : undefined })); }));

widget = {
  layout: 2,
  initialState: { log: {} }, refreshMinutes: 720,
  timeline(ctx) { const d = new Date(ctx.now); return [new Date(d.getFullYear(), d.getMonth(), d.getDate(), 14).getTime() + 1000, ...midnights(ctx.now).map(x => x.at)].filter(at => at > ctx.now).map(at => ({ at, state: {} })); },
  actions: {
    marcar(ctx, a) { const k = dayKey(ctx.now, ctx.timeZone), s = a?.s === "m" || a?.s === "n" ? a.s : turno(ctx), d = { ...(ctx.state.log[k] || {}) };
      d[s] = a?.value ?? (a?.s ? !d[s] : true); ctx.state.log[k] = d;
      const keys = Object.keys(ctx.state.log).sort(); while (keys.length > 90) delete ctx.state.log[keys.shift()]; },
  },
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, n = cartas(ctx), s = turno(ctx), feito = !!dia(ctx)[s], tudo = n >= META;
    if (f === "small") { const botao = feito ? Button({ action: "marcar", args: { s, value: false } }, HStack({ spacing: 6, maxWidth: "infinity", height: 36, border: { color: { color: SOFT, opacity: 0.3 }, width: 1 }, clip: "capsule" },
          Icon("arrow-bend-up-left", { font: 17, weight: "semibold", color: SOFT }), t("Desfazer", 15, "semibold", { padding: { trailing: 4 } })))
        : Button({ action: "marcar", args: { s, value: true } }, HStack({ spacing: 6, maxWidth: "infinity", height: 36, padding: { horizontal: 12 }, background: LIME, clip: "capsule" },
          Icon("check", { font: 17, weight: "semibold", color: DARK }), t("Feita", 15, "semibold", { color: DARK, padding: { trailing: 4 } })));
      return VStack({ ...root, align: "leading", spacing: 4 },
        t("Flashcards", 15, "semibold"),
        HStack({ spacing: 8, align: "center" }, anel(ctx, 60, 20), VStack({ align: "leading", spacing: 4, ...LEFT }, second("de " + META, 13), second("cartas", 13))),
        Spacer({ minLength: 0 }), VStack({ margin: { bottom: -4 } }, botao)); }
    if (f === "medium") return HStack({ ...root, spacing: 16 },
      anel(ctx, H - 40, 28),
      VStack({ align: "leading", spacing: 0, ...FULL }, sessao(ctx, "m", 40), sessao(ctx, "n", 40), Spacer({ minLength: 0 }), second(seq(ctx) ? "Sequência: " + seq(ctx) + (seq(ctx) === 1 ? " dia" : " dias") : "Meta: " + META + " cartas por dia", 13)));
    const xl = f === "extraLarge", d = xl ? 160 : 120;
    const stats = () => HStack({ spacing: 8 }, [["Sequência", seq(ctx) + (seq(ctx) === 1 ? " dia" : " dias")], ["Neste mês", mesN() + " cartas"]].map(([l, v]) => VStack({ align: "leading", spacing: 2, ...LEFT, padding: 12, background: "#26272B", cornerRadius: 16 }, second(l, 15), t(v, 17, "bold"))));
    const mesN = () => Object.entries(ctx.state.log).filter(([k]) => k.slice(0, 7) === dayKey(ctx.now, ctx.timeZone).slice(0, 7)).reduce((a, [, v]) => a + (v.m ? POR : 0) + (v.n ? POR : 0), 0);
    if (f === "extraWide") return HStack({ ...root, spacing: 32, align: "top" },
      VStack({ align: "leading", spacing: 12, ...FULL }, HStack({ spacing: 16, align: "center" }, anel(ctx, 140, 34), VStack({ align: "leading", spacing: 0, ...LEFT }, sessao(ctx, "m", 44), sessao(ctx, "n", 44), second("2 sessões de " + POR, 13))), Spacer({ minLength: 0 }), abrir(40)),
      VStack({ align: "leading", spacing: 12, ...FULL }, second("Últimos 7 dias", 13), semana(ctx, 150), Spacer({ minLength: 0 }), stats()));
    const mes = Object.entries(ctx.state.log).filter(([k]) => k.slice(0, 7) === dayKey(ctx.now, ctx.timeZone).slice(0, 7)).reduce((a, [, v]) => a + (v.m ? POR : 0) + (v.n ? POR : 0), 0);
    return VStack({ ...root, align: "leading", spacing: 12 },
      HStack({ spacing: 16, align: "center" }, anel(ctx, d, xl ? 34 : 28), VStack({ align: "leading", spacing: 0, ...LEFT }, sessao(ctx, "m", 44), sessao(ctx, "n", 44), second("2 sessões de " + POR, 13))),
      second("Últimos 7 dias", 13), semana(ctx, xl ? 130 : 56),
      xl ? HStack({ spacing: 8 }, [["Sequência", seq(ctx) + (seq(ctx) === 1 ? " dia" : " dias")], ["Neste mês", mes + " cartas"]].map(([l, v]) => VStack({ align: "leading", spacing: 2, ...LEFT, padding: 12, background: "#26272B", cornerRadius: 16 }, second(l, 15), t(v, 17, "bold"))).concat()) : null,
      Spacer({ minLength: 0 }), abrir(40));
  },
  control: ctx => ({ title: "Sessão feita", value: cartas(ctx) + " de " + META, icon: "check", action: "marcar" }),
  lockScreen: {
    circular: ctx => Gauge({ value: cartas(ctx), min: 0, max: META, valueLabel: String(cartas(ctx)), label: "Cartas", style: "circularCapacity" }),
    rectangular: ctx => VStack({ align: "leading", spacing: 0, ...LEFT }, Text("Flashcards", { font: 15, weight: "semibold" }), Text(cartas(ctx) + " de " + META + " cartas", { font: 15, lineLimit: 1, minScale: 0.6 }), Progress({ value: cartas(ctx), total: META })),
    inline: ctx => Text("Flashcards: " + cartas(ctx) + " de " + META),
  },
  extraWide: ctx => widget.render(ctx),
};
