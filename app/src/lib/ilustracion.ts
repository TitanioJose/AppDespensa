// Ilustración (emoji) por producto. Profeco no publica fotos ni códigos de barras,
// así que se elige por el nombre genérico del producto y, si no, por su categoría.
import { sinAcentos } from './comparar';

// Categorías que no son de comida: mandan sobre el nombre (ej. "EXTRACTORES DE JUGOS" es un aparato).
const NO_COMIDA: [RegExp, string][] = [
  [/aparato|electr/, '🔌'], [/medicamento/, '💊'], [/escolar/, '✏️'], [/cuidado personal/, '🧼'], [/deportivo/, '⚽'],
];

const PRODUCTOS: [RegExp, string][] = [
  [/^huevo/, '🥚'], [/alimento preparado para ninos|formula lactea/, '🍼'], [/leche|producto lacteo|yog/, '🥛'],
  [/queso/, '🧀'], [/mantequilla|margarina/, '🧈'], [/avellana|cacao|chocolate/, '🍫'], [/crema de cacahuate/, '🥜'],
  [/crema/, '🥛'], [/helado/, '🍨'],
  [/^arroz|harina de arroz/, '🍚'], [/avena|cereal|granola/, '🥣'], [/frijol|alubia|garbanzo|lenteja|\bhaba\b/, '🫘'],
  [/amaranto|chia|linaza|girasol|ajonjoli|soya$/, '🌱'],
  [/tortilla|tostada|maiz/, '🫓'], [/hot cakes/, '🥞'], [/harina/, '🌾'], [/pan dulce|pastelillo/, '🥐'],
  [/^pan\b|bolillo|empanizador/, '🍞'], [/pasta para sopa|espagueti|sopa/, '🍝'], [/galleta/, '🍪'],
  [/aceituna|alcaparra|aceite de oliva/, '🫒'], [/aceite/, '🫗'], [/manteca|grasa/, '🧈'],
  [/azucar|piloncillo/, '🍬'], [/\bsal\b|pimienta|oregano|comino|clavo|canela|tomillo|laurel|curcuma|vainilla|hornear/, '🧂'],
  [/cafe/, '☕'], [/^te\b/, '🍵'], [/miel/, '🍯'], [/cajeta|flan|gelatina/, '🍮'], [/mermelada/, '🍓'],
  [/camaron|jaiba|almeja|pulpo|ostion|calamar|langost|callo/, '🦐'],
  [/atun|sardina|salmon|pescado|mojarra|tilapia|basa|robal|charal|nilo|huachinango|sierra|bagre|trucha|merluza|surimi/, '🐟'],
  [/pollo|pavo/, '🍗'], [/\bres\b|ternera/, '🥩'], [/cerdo|chuleta|puerco/, '🥓'],
  [/jamon|salchicha|chorizo|mortadela|tocino|pastel pimiento/, '🌭'],
  [/refresco|bebida|agua con gas|agua sin gas/, '🥤'], [/jugo|nectar/, '🧃'], [/cerveza/, '🍺'],
  [/\b(tequila|ron|brandy|whisky|vino|licor)\b/, '🥃'], [/papas fritas|cacahuate|nuez|almendra/, '🥜'],
  [/mayonesa|mostaza|salsa|catsup|mole|concentrado|vinagre|\bdip\b/, '🫙'], [/chile/, '🌶️'],
  [/mezcla|combinado|guarnicion/, '🥕'], [/alimentos preparados|pollo rostizado/, '🍲'],
  [/aguacate/, '🥑'], [/platano/, '🍌'], [/manzana|granada/, '🍎'], [/naranja|mandarina|toronja/, '🍊'], [/limon|\blima\b/, '🍋'],
  [/fresa/, '🍓'], [/\buva\b|pasa/, '🍇'], [/mango/, '🥭'], [/\bpina\b/, '🍍'], [/sandia/, '🍉'], [/melon|papaya/, '🍈'],
  [/durazno/, '🍑'], [/\bpera\b|peron/, '🍐'], [/kiwi/, '🥝'], [/coco/, '🥥'],
  [/jitomate|tomate/, '🍅'], [/^papa\b/, '🥔'], [/cebolla/, '🧅'], [/\bajo\b/, '🧄'], [/zanahoria/, '🥕'],
  [/brocoli|coliflor/, '🥦'], [/lechuga|acelga|espinaca|apio|cilantro|perejil|col\b|nopal|verdolaga|romerito/, '🥬'],
  [/pepino|calabaza|chayote/, '🥒'], [/elote/, '🌽'], [/champinon/, '🍄'], [/chicharo|ejote/, '🫛'], [/pimiento/, '🫑'],
  [/betabel|jicama|rabano|camote/, '🍠'],
  [/papel higienico|servilleta|toalla de papel/, '🧻'], [/panal/, '🧷'], [/pilas/, '🔋'], [/lampara/, '💡'],
  [/detergente|blanqueador|suavizante|limpiador|jabon|desinfectante|microbicida|insecticida|toallita/, '🧴'],
];

const CATEGORIAS: [RegExp, string][] = [
  [/fruta/, '🍎'], [/hortaliza|legumbre/, '🥬'], [/carne|ave|embutido/, '🥩'], [/pescado|marisco/, '🐟'], [/leche|lacte/, '🥛'],
  [/bebida|refresco/, '🥤'], [/higiene/, '🧻'], [/detergente/, '🧴'], [/condimento/, '🧂'], [/golosina|chocolate/, '🍬'],
  [/licor|vino/, '🥃'], [/utensilio|domestico/, '🍳'],
];

const cache = new Map<string, string>();

export function ilustracion(producto: string, categoria = ''): string {
  const k = `${producto}|${categoria}`;
  let e = cache.get(k);
  if (!e) {
    const p = sinAcentos(producto);
    const c = sinAcentos(categoria);
    e =
      NO_COMIDA.find(([re]) => re.test(c))?.[1] ??
      PRODUCTOS.find(([re]) => re.test(p))?.[1] ??
      CATEGORIAS.find(([re]) => re.test(c))?.[1] ??
      '🛒';
    cache.set(k, e);
  }
  return e;
}
