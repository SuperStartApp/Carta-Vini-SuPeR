import { Document, Image as PdfImage, Link, Page, Path, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import { Children, isValidElement, type ReactNode } from "react";
import { printCopy, type PrintMenu } from "./print-menu-model";
import type { PrintOptions, winePrintOptions } from "./print-wine-options";
import { qrQuietZone } from "./restaurant-qr-format";

const styles = StyleSheet.create({
  page: { paddingTop: 51, paddingBottom: 58, paddingHorizontal: 54, backgroundColor: "#ffffff", color: "#241d20", fontFamily: "Helvetica", fontSize: 10 },
  intro: { marginBottom: 19, borderBottomWidth: 0.55, borderBottomColor: "#c9b8be", paddingBottom: 17, textAlign: "center" },
  restaurant: { fontFamily: "Helvetica-Bold", fontSize: 10, letterSpacing: 1.35, marginBottom: 8 },
  title: { fontFamily: "Times-Roman", fontSize: 43, lineHeight: 1.03 },
  subtitle: { color: "#645961", fontFamily: "Helvetica-Oblique", fontSize: 10, marginTop: 5, marginBottom: 5 },
  logo: { width: 112, height: 54, objectFit: "contain", alignSelf: "center", marginBottom: 12 },
  draft: { marginTop: 6, fontFamily: "Helvetica-Oblique", fontSize: 9, color: "#645961" },
  section: { fontFamily: "Times-Roman", fontSize: 30, marginTop: 18, marginBottom: 4 },
  formulaPrice: { fontFamily: "Helvetica-Bold", fontSize: 13, marginBottom: 5 },
  category: { fontFamily: "Times-Roman", fontSize: 24, marginTop: 16, marginBottom: 5 },
  country: { fontFamily: "Helvetica-Bold", fontSize: 8, letterSpacing: 1.25, color: "#61545a", marginTop: 9, marginBottom: 2 },
  region: { fontFamily: "Times-Bold", fontSize: 14, marginTop: 6, marginBottom: 3 },
  winery: { fontFamily: "Helvetica-Bold", fontSize: 11, marginTop: 6, marginBottom: 4 },
  legend: { fontFamily: "Times-Roman", fontSize: 18, marginTop: 10, marginBottom: 4 },
  legendLine: { fontSize: 9.5, lineHeight: 1.2, marginBottom: 4 },
  legendName: { fontFamily: "Helvetica-Bold" },
  row: { flexDirection: "row", alignItems: "flex-start", paddingBottom: 6 },
  wine: { flex: 1, paddingRight: 18 },
  name: { fontFamily: "Times-Bold", fontSize: 12, lineHeight: 1.13 },
  details: { color: "#51454c", fontSize: 9.5, marginTop: 2, lineHeight: 1.2 },
  allergens: { color: "#40353b", fontFamily: "Helvetica-Bold", fontSize: 9, marginTop: 4 },
  pairing: { fontFamily: "Helvetica-Oblique", fontSize: 9, marginTop: 4 },
  pairingLabel: { fontFamily: "Helvetica-Bold", color: "#645961", fontSize: 8.5, marginTop: 5 },
  price: { width: 79, textAlign: "right", fontSize: 11.5 },
  runningHeader: { position: "absolute", top: 24, left: 54, right: 54 },
  runningTitle: { color: "#645961", fontFamily: "Helvetica-Bold", fontSize: 8, letterSpacing: 0.4, maxLines: 1 },
  runningContext: { fontSize: 8, lineHeight: 1.1, marginTop: 2, maxLines: 2 },
  footer: { position: "absolute", bottom: 30, left: 54, right: 54, borderTopWidth: 0.45, borderTopColor: "#c9b8be",
    paddingTop: 7, flexDirection: "row", justifyContent: "space-between", color: "#675c62", fontSize: 8 },
  qr: { alignSelf: "center", marginTop: 10, alignItems: "center", textAlign: "center", fontSize: 8, color: "#51454c" },
  dates: { marginTop: 9, fontFamily: "Helvetica-Bold", fontSize: 9 },
  occasionCopy: { textAlign: "center", fontSize: 11, lineHeight: 1.4, marginBottom: 8 },
  conditions: { textAlign: "center", color: "#51454c", lineHeight: 1.3, marginBottom: 10 },
  inclusions: { backgroundColor: "#f6f2ee", padding: 5, marginTop: 5, fontSize: 9, lineHeight: 1.2 },
  priceLabel: { textAlign: "right", fontSize: 8.5, color: "#51454c", marginTop: 3 },
});

const compactSpace = { formulaPrice: 0, category: 13, country: 8, region: 5, winery: 5, section: 18, subtitle: 5, legend: 10 };

function firstWineContext(children: ReactNode, contexts: Map<string, string>) {
  for (const child of Children.toArray(children)) {
    // React-pdf 4.9.2 passes the placed page fragments to layout as React elements.
    if (isValidElement<{ node?: { props?: { id?: string } } }>(child)) {
      const id = child.props.node?.props?.id;
      if (id && contexts.has(id)) return contexts.get(id);
    }
  }
}

export function PrintWineDocument({ model, options }: { model: PrintMenu; options: Pick<typeof winePrintOptions, "size" | "orientation"> & Pick<PrintOptions, "language" | "descriptions"> }) {
  const contexts = new Map(model.rows.map(wine => [wine.id, wine.continuation]));
  const wholeWord = (word: string) => [word];
  const ink = { color: model.accent };
  const copy = printCopy[options.language];
  const qr = model.qr;
  const svgSize = qr ? qr.size + 2*qrQuietZone : 0;
  const path = qr?.dark.flatMap((dark,i) => dark ?
    [`M${i%qr.size+qrQuietZone} ${Math.floor(i/qr.size)+qrQuietZone}h1v1h-1z`] : []).join("");
  return <Document title={`${model.title} · ${model.restaurant}`} author={model.restaurant} language={options.language}>
    <Page size={options.size} orientation={options.orientation} style={styles.page}
      layout={({ children, pageNumber = 1, totalPages }) => <>
        {children}
        {pageNumber > 1 && <View style={styles.runningHeader}>
          <Text style={styles.runningTitle}>{model.restaurant}  ·  {model.title}</Text>
          <Text style={[styles.runningContext,ink]}>{firstWineContext(children, contexts)}</Text>
        </View>}
        <View style={styles.footer}>
          <Text>SuPeR Wine &amp; Menu</Text>
          <Text>{pageNumber}{totalPages ? ` / ${totalPages}` : ""}</Text>
        </View>
      </>}>
      <View wrap={false} style={styles.intro}>
        {model.logo && <PdfImage src={model.logo} style={styles.logo} />}
        <Text style={[styles.restaurant,ink]}>{model.restaurant}</Text>
        <Text style={styles.title}>{model.title}</Text>
        {model.subtitle && <Text style={styles.subtitle}>{model.subtitle}</Text>}
        {model.occasion?.dates && <Text style={[styles.dates,ink]}>{model.occasion.dates}</Text>}
        {model.draft && <Text style={styles.draft}>{copy.draft}</Text>}
        {qr && <View style={styles.qr}>
          <Svg width={72} height={72} viewBox={`0 0 ${svgSize} ${svgSize}`}><Path fill="#241d20" d={path!} /></Svg>
          <Link src={qr.url} style={ink}>{model.occasion ? (options.language === "it" ? "Occasione online" : "View the occasion") : copy.qr}</Link>
        </View>}
      </View>
      {model.occasion?.introduction && <Text style={styles.occasionCopy}>{model.occasion.introduction}</Text>}
      {model.occasion?.conditions && <Text style={styles.conditions}>{model.occasion.conditions}</Text>}
      {model.rows.map(wine => <View key={wine.id} id={wine.id} wrap={wine.allowWrap ?? false} break={wine.pageBreak} minPresenceAhead={wine.keepWithNext}>
        {wine.headings.map(heading => <Text key={heading.level} style={[styles[heading.level],
          ...(heading.level === "section" || heading.level === "formulaPrice" || heading.level === "category" || heading.level === "winery" || heading.level === "legend" ? [ink] : []),
          ...(!options.descriptions ? [{ marginTop: compactSpace[heading.level] }] : [])]}>
          {heading.level === "country" ? heading.text.toLocaleUpperCase("it") : heading.text}
        </Text>)}
        {wine.legend ? <Text style={styles.legendLine}>
          {wine.name && <Text style={styles.legendName}>{wine.name}{wine.details ? " — " : ""}</Text>}{wine.details}
        </Text> : <View style={styles.row}>
          <View style={styles.wine}>
            {wine.name && <Text style={styles.name} hyphenationCallback={wholeWord}>{wine.name}</Text>}
            {wine.details && <Text style={styles.details}>{wine.details}</Text>}
            {wine.description && <Text style={styles.details}>{wine.description}</Text>}
            {wine.allergens && <Text style={styles.allergens}>{wine.allergens}</Text>}
            {!!wine.pairings?.length && <Text style={styles.pairingLabel}>{copy.suggested}</Text>}
            {wine.pairings?.map(pair => <Text key={pair} style={[styles.pairing,ink]}>{pair}</Text>)}
          </View>
          {wine.priceLabel ? <View style={{ width: styles.price.width }}>
            {wine.price && <Text style={styles.price}>{wine.price}</Text>}
            <Text style={styles.priceLabel}>{wine.priceLabel}</Text>
          </View> : wine.price ? <Text style={styles.price}>{wine.price}</Text> : null}
        </View>}
        {wine.inclusions && <Text style={styles.inclusions}>{wine.inclusions}</Text>}
      </View>)}
    </Page>
  </Document>;
}
