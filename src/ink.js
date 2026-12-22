// Dos colores fijos en todo el juego: verde = número de los dados (y lo que se les suma), violeta rosado = multiplicador.
// Se definen una sola vez aquí y en --dado / --mult de nat.css.
export const INK = { dado: '#86ec6a', mult: '#f294ff' };
const wrap = (k, t) => `<em class="n-${k}">${t}</em>`;
// números que no son de dados ni de daño: monedas, corazones, tiradas, porcentajes, conteos…
const UNIT = /^(º|\.º|\s*%|\s*♥|\s+(óbolo|coraz|solo coraz|tirada|jefe|trampa|reliquia|veces|runa|choque|crítico|de ellas)|\s+(en|de cada|de) \d|\s+a \d+ óbolo)/i;
const COUNT = /(\d en|de cada|a menos de|revives con|máxima pasa a|curan) ?$/i;
// la moneda del juego: la palabra óbolo siempre va en dorado
export const oro = t => String(t).replace(/óbolos?/gi, '<em class="n-oro">$&</em>');
export function tinta(text) {
  return oro(String(text).split(/(<[^>]*>)/).map((part, i) => i % 2 ? part : part.replace(
    /([x×]\d+(?:\.\d+)?)|(el doble(?! de)|vale doble|la mitad(?= de daño|\.|$|:)|½)|(\d+-\d+|[+-]?\d+(?:\.\d+)?)/gi,
    (m, mul, word, num, at) => {
      const before = part.slice(0, at), after = part.slice(at + m.length);
      if (mul) return wrap('mult', m);
      if (word) return /^la mitad/i.test(m) && !/(hacen?|baja a|Daño a|hacen:?) $/i.test(before) ? m : wrap('mult', m);
      return UNIT.test(after) || COUNT.test(before) || /\w$/.test(before) ? m : wrap('dado', m);
    })).join(''));
}
// color de un anuncio entero («+10», «RUNA x2», «QUEMADO 18→9»); nada si no habla de dados ni de multiplicar
export const inkOf = t => /óbolo|♥/.test(t) ? '' : /[x×]\d|½/.test(t) ? INK.mult : /[+-]\d|→/.test(t) ? INK.dado : '';
