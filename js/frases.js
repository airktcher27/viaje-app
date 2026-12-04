// Frases útiles por idioma. Cada viaje elige su idioma: si es español, la pestaña de frases no aparece.
// Para un idioma nuevo basta con agregar un pack aquí (mismas situaciones).
// La pronunciación está escrita como se leería en español. El audio usa la voz del celular
// (en Android funciona sin internet si la voz de ese idioma está descargada en «Texto a voz»).

export const SITUACIONES = {
  basico: "Lo básico",
  transporte: "Taxi y transporte",
  hotel: "Hotel",
  comida: "Restaurante",
  compras: "Compras y dinero",
  direcciones: "Cómo llegar",
  salud: "Salud",
  emergencia: "Emergencia",
};

const pt = {
  nombre: "Portugués (Brasil)",
  voz: "pt-BR",
  frases: [
    ["basico", "Hola, buenos días", "Olá, bom dia", "olá, bom chía"],
    ["basico", "Buenas tardes / buenas noches", "Boa tarde / boa noite", "boa tárchi / boa nóichi"],
    ["basico", "Gracias (lo dice un hombre / una mujer)", "Obrigado / Obrigada", "obrigádu / obrigáda"],
    ["basico", "Por favor", "Por favor", "por favór"],
    ["basico", "Disculpe", "Com licença", "com lisénsa"],
    ["basico", "No hablo portugués, ¿habla español?", "Não falo português, você fala espanhol?", "nãu fálu portuguéis, vosé fála españól?"],
    ["basico", "¿Puede hablar más despacio?", "Pode falar mais devagar?", "pódchi falár mais devagár?"],
    ["basico", "No entiendo", "Não entendi", "nãu entendchí"],
    ["transporte", "¿Me lleva a esta dirección?", "Pode me levar para este endereço?", "pódchi mi levár pára éstchi enderésu?"],
    ["transporte", "¿Cuánto cuesta hasta el aeropuerto?", "Quanto custa até o aeroporto?", "cuántu cústa atẽ u aeropórtu?"],
    ["transporte", "Pare aquí, por favor", "Pode parar aqui, por favor", "pódchi parár akí, por favór"],
    ["transporte", "¿Dónde compro el pasaje?", "Onde compro a passagem?", "ónchi cómpru a pasáyẽ?"],
    ["transporte", "¿A qué hora sale el bus?", "Que horas sai o ônibus?", "ki óras sái u ónibus?"],
    ["hotel", "Tengo una reserva a nombre de…", "Tenho uma reserva no nome de…", "téñu úma rezérva nu nómi chi…"],
    ["hotel", "¿A qué hora es el check-out?", "Que horas é o check-out?", "ki óras é u checáut?"],
    ["hotel", "¿Me guarda las maletas?", "Pode guardar minhas malas?", "pódchi guardár míñas málas?"],
    ["hotel", "¿Cuál es la clave del wifi?", "Qual é a senha do wi-fi?", "cuáu é a séña du uaifái?"],
    ["comida", "Una mesa para dos, por favor", "Uma mesa para dois, por favor", "úma mésa pára dóis, por favór"],
    ["comida", "La cuenta, por favor", "A conta, por favor", "a cónta, por favór"],
    ["comida", "¿Qué me recomienda?", "O que você recomenda?", "u ki vosé recoménda?"],
    ["comida", "Sin carne, por favor", "Sem carne, por favor", "sẽ cárni, por favór"],
    ["comida", "Agua sin gas", "Água sem gás", "água sẽ gáis"],
    ["compras", "¿Cuánto cuesta?", "Quanto custa?", "cuántu cústa?"],
    ["compras", "¿Acepta tarjeta?", "Aceita cartão?", "aséita cartãu?"],
    ["compras", "¿Dónde hay un cajero?", "Onde tem um caixa eletrônico?", "ónchi tẽ ũ cáicha eletrónicu?"],
    ["compras", "Es muy caro", "Está muito caro", "está múitu cáru"],
    ["direcciones", "¿Dónde queda…?", "Onde fica…?", "ónchi fíca…?"],
    ["direcciones", "¿Está lejos / cerca?", "É longe / perto?", "é lónyi / pértu?"],
    ["direcciones", "A la derecha / a la izquierda / derecho", "À direita / à esquerda / em frente", "a chiréita / a eskérda / ẽ frénchi"],
    ["direcciones", "¿Dónde está el baño?", "Onde fica o banheiro?", "ónchi fíca u bañéiru?"],
    ["salud", "Necesito un médico", "Preciso de um médico", "presízu chi ũ médicu"],
    ["salud", "¿Dónde hay una farmacia?", "Onde tem uma farmácia?", "ónchi tẽ úma farmásia?"],
    ["salud", "Soy alérgico a…", "Sou alérgico a…", "sóu alérgicu a…"],
    ["salud", "Me duele aquí", "Dói aqui", "dói akí"],
    ["emergencia", "¡Ayuda!", "Socorro!", "socóhu!"],
    ["emergencia", "Llame a la policía", "Chame a polícia", "cháme a polísia"],
    ["emergencia", "Me robaron", "Fui roubado", "fui roubádu"],
    ["emergencia", "Perdí mi pasaporte / mi cédula", "Perdi meu passaporte / minha identidade", "perchí méu pasapórtchi / míña identidádchi"],
  ],
};

const en = {
  nombre: "Inglés",
  voz: "en-US",
  frases: [
    ["basico", "Hola, buenos días", "Hi, good morning", "jai, gud mórnin"],
    ["basico", "Gracias", "Thank you", "zénk iú"],
    ["basico", "Disculpe", "Excuse me", "ekskiús mi"],
    ["basico", "¿Puede hablar más despacio?", "Could you speak more slowly?", "kud iú spik mor slóuli?"],
    ["basico", "No entiendo", "I don't understand", "ai dóunt anderstánd"],
    ["transporte", "¿Me lleva a esta dirección?", "Can you take me to this address?", "kan iú teik mi tu dis ádres?"],
    ["transporte", "¿Cuánto cuesta hasta el aeropuerto?", "How much is it to the airport?", "jáu mach is it tu di érport?"],
    ["transporte", "Pare aquí, por favor", "Stop here, please", "stop jir, plis"],
    ["transporte", "¿A qué hora sale el bus?", "What time does the bus leave?", "uát taim das de bas liv?"],
    ["hotel", "Tengo una reserva a nombre de…", "I have a reservation under…", "ai jav a reservéishon ánder…"],
    ["hotel", "¿A qué hora es el check-out?", "What time is check-out?", "uát taim is chekáut?"],
    ["hotel", "¿Me guarda las maletas?", "Can you keep my bags?", "kan iú kip mai bags?"],
    ["hotel", "¿Cuál es la clave del wifi?", "What's the wifi password?", "uáts de uaifai pásuord?"],
    ["comida", "Una mesa para dos", "A table for two, please", "a téibol for tu, plis"],
    ["comida", "La cuenta, por favor", "The check, please", "de chek, plis"],
    ["comida", "Sin carne", "No meat, please", "nou mit, plis"],
    ["compras", "¿Cuánto cuesta?", "How much is it?", "jáu mach is it?"],
    ["compras", "¿Acepta tarjeta?", "Do you take cards?", "du iú teik kards?"],
    ["compras", "¿Dónde hay un cajero?", "Where is an ATM?", "uér is an ei-ti-ém?"],
    ["direcciones", "¿Dónde queda…?", "Where is…?", "uér is…?"],
    ["direcciones", "A la derecha / izquierda / derecho", "Right / left / straight ahead", "rait / left / stréit ajéd"],
    ["direcciones", "¿Dónde está el baño?", "Where is the restroom?", "uér is deréstrum?"],
    ["salud", "Necesito un médico", "I need a doctor", "ai nid a dóctor"],
    ["salud", "¿Dónde hay una farmacia?", "Where is a pharmacy?", "uér is a fármasi?"],
    ["salud", "Soy alérgico a…", "I'm allergic to…", "aim alérchik tu…"],
    ["emergencia", "¡Ayuda!", "Help!", "jelp!"],
    ["emergencia", "Llame a la policía", "Call the police", "kol de polís"],
    ["emergencia", "Me robaron", "I've been robbed", "aiv bin robd"],
    ["emergencia", "Perdí mi pasaporte", "I lost my passport", "ai lost mai pásport"],
  ],
};

export const PACKS = { pt, en };
export const tienePack = (idioma) => !!PACKS[idioma];

export function frasesDe(idioma, propias = []) {
  const pack = PACKS[idioma];
  const base = (pack?.frases || []).map(([situacion, es, trad, pron], i) => ({ id: `${idioma}-${i}`, situacion, es, trad, pron }));
  return [...base, ...propias.map((f) => ({ ...f, propia: true }))];
}

export function hablar(texto, idioma) {
  if (!("speechSynthesis" in window)) return false;
  const voz = PACKS[idioma]?.voz || idioma;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(texto.replace(/\(.*?\)/g, ""));
  u.lang = voz;
  u.rate = 0.85;
  const v = speechSynthesis.getVoices().find((x) => x.lang?.toLowerCase().startsWith(voz.toLowerCase().slice(0, 2)));
  if (v) u.voice = v;
  speechSynthesis.speak(u);
  return true;
}
