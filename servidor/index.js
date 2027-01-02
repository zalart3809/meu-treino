// Guarda só o endereço de notificação do aparelho e a hora do aviso. Nada de treinos ou medidas.
import { DurableObject } from 'cloudflare:workers';

const HOSTS = [/^web\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/];
const VEZES = 3, INTERVALO = 2500, MAX = 20 * 60;
const b64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const txt = (s) => b64(new TextEncoder().encode(s));
const hex = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');

function enderecoOk(e, env) {
  try {
    const u = new URL(e);
    if (env.TESTE_HOST && u.host === env.TESTE_HOST) return true;
    return e.length < 1000 && u.protocol === 'https:' && !u.port && HOSTS.some((h) => h.test(u.hostname));
  } catch { return false; }
}

export class Aviso extends DurableObject {
  // --- chaves: um único objeto cria e guarda o par, a parte privada nunca sai da Cloudflare ---
  async par() {
    let k = await this.ctx.storage.get('par');
    if (!k) {
      const p = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
      k = { priv: await crypto.subtle.exportKey('jwk', p.privateKey), pub: b64(await crypto.subtle.exportKey('raw', p.publicKey)) };
      await this.ctx.storage.put('par', k);
    }
    return k;
  }
  async publica() { return (await this.par()).pub; }
  async assinar(aud) {
    const k = await this.par();
    const chave = await crypto.subtle.importKey('jwk', k.priv, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    const corpo = txt(JSON.stringify({ typ: 'JWT', alg: 'ES256' })) + '.' + txt(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 3600, sub: this.env.ORIGEM + '/meu-treino/' }));
    const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, chave, new TextEncoder().encode(corpo));
    return `vapid t=${corpo}.${b64(sig)}, k=${k.pub}`;
  }
  // --- avisos: um objeto por aparelho ---
  async armar(endpoint, em, n) {
    if (n <= ((await this.ctx.storage.get('n')) ?? 0)) return false;
    await this.ctx.storage.put({ n, endpoint, falta: VEZES });
    await this.ctx.storage.setAlarm(Date.now() + em * 1000);
    return true;
  }
  async cancelar(n) {
    if (n <= ((await this.ctx.storage.get('n')) ?? 0)) return false;
    await this.ctx.storage.put({ n, falta: 0 });
    await this.ctx.storage.deleteAlarm();
    return true;
  }
  async alarm() {
    const { endpoint, falta = 0, n } = Object.fromEntries(await this.ctx.storage.get(['endpoint', 'falta', 'n']));
    if (!endpoint || falta < 1) return;
    let r;
    try {
      const auth = await this.env.AVISO.get(this.env.AVISO.idFromName('chaves')).assinar(new URL(endpoint).origin);
      r = await fetch(endpoint, { method: 'POST', headers: { Authorization: auth, TTL: '60', Urgency: 'high', 'Content-Length': '0' } });
      if (!r.ok) console.log('push recusado', r.status, (await r.text()).slice(0, 200));
    } catch (e) { console.log('push falhou', String(e)); }
    // cancelado ou rearmado enquanto enviava: não mexe
    if ((await this.ctx.storage.get('n')) !== n) return;
    if (r && (r.status === 404 || r.status === 410)) return void (await this.ctx.storage.put('falta', 0));
    await this.ctx.storage.put('falta', falta - 1);
    if (falta > 1) await this.ctx.storage.setAlarm(Date.now() + INTERVALO);
  }
}

export default {
  async fetch(req, env) {
    const cors = { 'Access-Control-Allow-Origin': env.ORIGEM, 'Access-Control-Allow-Methods': 'GET,POST', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
    const resp = (o, status = 200) => Response.json(o, { status, headers: cors });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const url = new URL(req.url);
    if (req.method === 'GET' && url.pathname === '/chave') return resp({ chave: await env.AVISO.get(env.AVISO.idFromName('chaves')).publica() });
    if (req.method !== 'POST' || req.headers.get('Origin') !== env.ORIGEM) return resp({ erro: 'nao permitido' }, 403);
    let d; try { const t = await req.text(); if (t.length > 2000) throw 0; d = JSON.parse(t); } catch { return resp({ erro: 'pedido invalido' }, 400); }
    if (typeof d?.endpoint !== 'string' || !enderecoOk(d.endpoint, env) || !Number.isSafeInteger(d.n) || d.n < 1 || d.n > Date.now() + 864e5) return resp({ erro: 'pedido invalido' }, 400);
    const obj = env.AVISO.get(env.AVISO.idFromName('ap-' + (await hex(d.endpoint))));
    if (url.pathname === '/armar') {
      if (!Number.isFinite(d.em) || d.em < 0 || d.em > MAX) return resp({ erro: 'tempo invalido' }, 400);
      return resp({ ok: await obj.armar(d.endpoint, d.em, d.n) });
    }
    if (url.pathname === '/cancelar') return resp({ ok: await obj.cancelar(d.n) });
    return resp({ erro: 'nao existe' }, 404);
  },
};
