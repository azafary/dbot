// Cifrado de los mensajes privados (límites y respuestas secretas) hacia el anfitrión.
// ECDH P-256 + AES-GCM con WebCrypto: solo el celular del anfitrión puede leerlos.
const ALG = { name: "ECDH", namedCurve: "P-256" } as const;

export interface Sobre { epk: JsonWebKey; iv: string; ct: string }

const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b)));
const deb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function generarLlaves(): Promise<{ publica: JsonWebKey; privada: JsonWebKey }> {
  const par = await crypto.subtle.generateKey(ALG, true, ["deriveKey"]);
  return {
    publica: await crypto.subtle.exportKey("jwk", par.publicKey),
    privada: await crypto.subtle.exportKey("jwk", par.privateKey),
  };
}

function clave(privada: CryptoKey, publica: CryptoKey) {
  return crypto.subtle.deriveKey({ name: "ECDH", public: publica }, privada, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

export async function sellar(publicaAnfitrion: JsonWebKey, dato: unknown): Promise<Sobre> {
  const efimera = await crypto.subtle.generateKey(ALG, true, ["deriveKey"]);
  const pub = await crypto.subtle.importKey("jwk", publicaAnfitrion, ALG, false, []);
  const k = await clave(efimera.privateKey, pub);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, new TextEncoder().encode(JSON.stringify(dato)));
  return { epk: await crypto.subtle.exportKey("jwk", efimera.publicKey), iv: b64(iv), ct: b64(ct) };
}

export async function abrir(privadaAnfitrion: JsonWebKey, s: Sobre): Promise<unknown> {
  const priv = await crypto.subtle.importKey("jwk", privadaAnfitrion, ALG, false, ["deriveKey"]);
  const epk = await crypto.subtle.importKey("jwk", s.epk, ALG, false, []);
  const k = await clave(priv, epk);
  const claro = await crypto.subtle.decrypt({ name: "AES-GCM", iv: deb64(s.iv) }, k, deb64(s.ct));
  return JSON.parse(new TextDecoder().decode(claro));
}
