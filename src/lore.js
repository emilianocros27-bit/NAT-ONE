// Textos del mundo: jefes, logros y consejos de la primera partida.
import { ROSTER } from './roster.js';

// [título, historia]
export const LORE = {
  goblin: ['El que robó la corona', 'Se coronó con el botín de un rey al que nunca vio. Cobra impuestos en dientes y los guarda en el saco.'],
  arana: ['Tejedora del primer piso', 'Cada hilo de su red es un nombre que alguien olvidó decir en voz alta antes de bajar.'],
  miconido: ['Señor de la podredumbre alegre', 'Donde cae un aventurero nace una corte. Él los llama «mis invitados».'],
  ogro: ['Puño de la caverna', 'No entiende el juego, pero entiende golpear la mesa. Hasta hoy, le ha bastado.'],
  harpia: ['La que trae el mal tiempo', 'Aprendió a volar dentro de una cueva sin cielo. Desde entonces el viento le debe un favor.'],
  kobold: ['Ingeniero de lo irreparable', 'Ha perdido once talleres, dos colas y ninguna discusión.'],
  bruja: ['Lee el futuro al revés', 'En su espejo el 20 es un 1 y los muertos te saludan primero.'],
  reina: ['Última noche de invierno', 'Detuvo su reino en el instante más feliz. Lleva siglos sin parpadear para no perderlo.'],
  mimico: ['Lo abriste tú', 'No finge ser un cofre. Finge que alguna vez dejó de serlo.'],
  liche: ['Autor de su propio epitafio', 'Escribió 400 libros para no morir. Nadie los ha leído y eso lo mantiene enojado.'],
  nigromante: ['Pastor de los que cayeron', 'Los huesos que ruedan en su mesa todavía recuerdan a quién pertenecían.'],
  titan: ['La montaña que se sentó', 'Durmió tanto que le construyeron un templo encima. Despertó cuando le pusieron una mesa.'],
  hierro: ['Armadura sin nadie dentro', 'El caballero murió hace mucho. La armadura decidió seguir con el turno.'],
  verdugo: ['Nunca pregunta el nombre', 'Afila la hoja entre tirada y tirada. El péndulo es su única manera de contar el tiempo.'],
  vacio: ['Te vio primero', 'Mira a todas partes a la vez, menos hacia adentro. Ahí no hay nada, y lo sabe.'],
  dragon: ['Fuego antiguo', 'Su tesoro no es el oro: son los dados de todos los que se sentaron antes que tú.'],
  kraken: ['Lo que hay debajo del fondo', 'Los mapas terminan donde empiezan sus brazos. La mesa flota porque él la sostiene.'],
  demonio: ['Dueño de la casa', 'Inventó el juego, inventó el 1 y nunca ha leído las reglas en voz alta.'],
  polilla: ['Devota de la última vela', 'Se comió la luna de su mundo y desde entonces brilla de culpa.'],
  cangrejo: ['Guardián del arrecife hundido', 'Camina de lado porque de frente ya no queda mar.'],
  buho: ['Portero de la medianoche', 'Guarda las llaves de todas las puertas del abismo. Ninguna abre hacia afuera.'],
  faraon: ['Reina de un desierto blanco', 'Mandó salar su propio reino para que durara para siempre. Duró. Nadie más lo hizo.'],
  reloj: ['Le sobra un segundo', 'Llegó tarde una sola vez. Lleva mil años corrigiendo ese segundo.'],
  eclipse: ['El día que no volvió', 'Un sol que miró demasiado tiempo hacia abajo. El abismo le devolvió la mirada y se quedó con ella.']
};
for (const id in ROSTER) LORE[id] = ROSTER[id].lore;

// logros: [id, nombre, descripción, estadística, meta]
export const FEATS = [
  ['f_runa', 'Primer paso', 'Cae sobre una runa.', 'runes', 1],
  ['f_nat1', 'Nat One', 'Saca un 1 natural. Bienvenido a la casa.', 'fumbles', 1],
  ['f_nat20', 'Veinte natural', 'Saca un 20 natural.', 'nat20', 1],
  ['f_curva', 'Muñeca fina', 'Haz un lanzamiento curvo.', 'curves', 1],
  ['f_trio', 'Tres iguales', 'Consigue un trío.', 'trios', 1],
  ['f_esc', 'Escalera al abismo', 'Consigue 5 escaleras.', 'straights', 5],
  ['f_limpio', 'Sin un rasguño', 'Derrota a un jefe sin perder corazones.', 'flawless', 1],
  ['f_limpio2', 'Intocable', 'Derrota a 25 jefes sin perder corazones.', 'flawless', 25],
  ['f_uno', 'De un solo golpe', 'Derrota a un jefe con la primera tirada.', 'oneshot', 1],
  ['f_100', 'Tres cifras', 'Haz 100 de daño en una tirada.', 'dmg', 100],
  ['f_500', 'La mesa tembló', 'Haz 500 de daño en una tirada.', 'dmg', 500],
  ['f_1000', 'Mil razones', 'Haz 1000 de daño en una tirada.', 'dmg', 1000],
  ['f_piso4', 'Mitad del descenso', 'Llega al piso 4.', 'floor', 4],
  ['f_piso8', 'El último asiento', 'Llega al piso 8.', 'floor', 8],
  ['f_gana', 'Saliste del abismo', 'Gana una partida.', 'wins', 1],
  ['f_gana10', 'Cliente frecuente', 'Gana 10 partidas.', 'wins', 10],
  ['f_inf', 'Sin fondo', 'Llega al piso 12 en modo infinito.', 'floor', 12],
  ['f_oro', 'Bolsillos pesados', 'Junta 40 óbolos.', 'gold', 40],
  ['f_caja', 'Curiosidad', 'Abre 10 cajas del mercader.', 'boxes', 10],
  ['f_ley', 'Pieza única', 'Consigue una reliquia que solo sale en cajas.', 'legend', 1],
  ['f_jefes', 'Media galería', 'Derrota a 12 jefes distintos.', 'bosses', 12],
  ['f_jefes24', 'Vieja guardia', 'Derrota a 24 jefes distintos.', 'bosses', 24],
  ['f_jefes50', 'Coleccionista de sombras', 'Derrota a 50 jefes distintos.', 'bosses', 50],
  ['f_jefes74', 'Bestiario completo', 'Derrota a los 74 jefes.', 'bosses', 74],
  ['f_reto', 'Cita con la casa', 'Termina un reto del día.', 'dailies', 1],
  ['f_reto7', 'Siete citas', 'Termina 7 retos del día.', 'dailies', 7],
  ['f_nat1x50', 'La casa siempre cobra', 'Saca 50 unos naturales.', 'fumbles', 50],
  ['f_nat20x50', 'Favorito del abismo', 'Saca 50 veintes naturales.', 'nat20', 50],
  ['f_vela4', 'Media noche', 'Gana con la Vela negra.', 'win_d4', 1],
  ['f_vela8', 'Oro puro', 'Gana con la Vela dorada.', 'win_d8', 1]
].map(([id, name, desc, key, goal]) => ({ id, name, desc, un: [key, goal, desc], feat: 1 }));

// consejos que salen una sola vez, justo cuando hacen falta
export const COACH = {
  tirar: 'Desliza un dado hacia arriba para lanzarlo. O toca <b>Lanzar</b>.',
  runa: 'Si un dado termina sobre una <b>runa morada</b>, su daño vale doble.',
  frasco: 'Arrastra la <b>poción</b> a la mesa y suéltala. Importa dónde cae.',
  combo: 'Dos iguales: <b>x1.5</b>. Tres iguales: <b>x3</b>. Tres seguidos: <b>+15</b>.',
  tiradas: 'Tienes 3 tiradas. Si se acaban, el jefe ataca y pierdes <b>1 corazón</b>.',
  estante: 'Toca una reliquia colgada para leer qué hace.'
};
