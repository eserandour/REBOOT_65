// asm65.js — REBOOT 65
// Assembleur 65C02 en deux passes, utilisable avec Node ou dans le navigateur.
// © 2026 ENTROPIE, licence MIT.
//
// Syntaxe :
//   ETIQ:  instruction            ; commentaire
//   NOM = expression              (constante ; peut être redéfinie avec la même valeur)
//   * = adresse   ou   .org adresse
//   .byte 1, $20, 'A', <ETIQ, >ETIQ
//   .word ETIQ, $1234
//   .text "TEXTE"                 (octets ISO-8859-15)
//   .shift "MOT"                  (dernier caractère avec le bit 7 à 1)
//   .res n [, valeur]             (réserve n octets)
//   .align n
// Expressions : $hex %binaire décimal 'c' * (adresse courante)
//   + - * / % << >> & ^ | ~ ; < (octet bas) > (octet haut) ; parenthèses.
// Adressage : #imm  zp  abs  zp,X  abs,Y  (zp,X)  (zp),Y  (zp)  (abs)  (abs,X)  A
//   « a:expr » force l'adressage absolu.

(function (root) {
'use strict';

const OPS = {};
function def(m, list) { OPS[m] = list; }
// mode -> opcode
def('ADC',{imm:0x69,zp:0x65,zpx:0x75,abs:0x6D,absx:0x7D,absy:0x79,indx:0x61,indy:0x71,zpind:0x72});
def('AND',{imm:0x29,zp:0x25,zpx:0x35,abs:0x2D,absx:0x3D,absy:0x39,indx:0x21,indy:0x31,zpind:0x32});
def('ASL',{acc:0x0A,zp:0x06,zpx:0x16,abs:0x0E,absx:0x1E});
def('BIT',{imm:0x89,zp:0x24,zpx:0x34,abs:0x2C,absx:0x3C});
def('BPL',{rel:0x10});def('BMI',{rel:0x30});def('BVC',{rel:0x50});def('BVS',{rel:0x70});
def('BCC',{rel:0x90});def('BCS',{rel:0xB0});def('BNE',{rel:0xD0});def('BEQ',{rel:0xF0});
def('BRA',{rel:0x80});
def('BRK',{imp:0x00});
def('CMP',{imm:0xC9,zp:0xC5,zpx:0xD5,abs:0xCD,absx:0xDD,absy:0xD9,indx:0xC1,indy:0xD1,zpind:0xD2});
def('CPX',{imm:0xE0,zp:0xE4,abs:0xEC});
def('CPY',{imm:0xC0,zp:0xC4,abs:0xCC});
def('DEC',{acc:0x3A,zp:0xC6,zpx:0xD6,abs:0xCE,absx:0xDE});
def('EOR',{imm:0x49,zp:0x45,zpx:0x55,abs:0x4D,absx:0x5D,absy:0x59,indx:0x41,indy:0x51,zpind:0x52});
def('CLC',{imp:0x18});def('SEC',{imp:0x38});def('CLI',{imp:0x58});def('SEI',{imp:0x78});
def('CLV',{imp:0xB8});def('CLD',{imp:0xD8});def('SED',{imp:0xF8});
def('INC',{acc:0x1A,zp:0xE6,zpx:0xF6,abs:0xEE,absx:0xFE});
def('JMP',{abs:0x4C,ind:0x6C,absxind:0x7C});
def('JSR',{abs:0x20});
def('LDA',{imm:0xA9,zp:0xA5,zpx:0xB5,abs:0xAD,absx:0xBD,absy:0xB9,indx:0xA1,indy:0xB1,zpind:0xB2});
def('LDX',{imm:0xA2,zp:0xA6,zpy:0xB6,abs:0xAE,absy:0xBE});
def('LDY',{imm:0xA0,zp:0xA4,zpx:0xB4,abs:0xAC,absx:0xBC});
def('LSR',{acc:0x4A,zp:0x46,zpx:0x56,abs:0x4E,absx:0x5E});
def('NOP',{imp:0xEA});
def('ORA',{imm:0x09,zp:0x05,zpx:0x15,abs:0x0D,absx:0x1D,absy:0x19,indx:0x01,indy:0x11,zpind:0x12});
def('TAX',{imp:0xAA});def('TXA',{imp:0x8A});def('DEX',{imp:0xCA});def('INX',{imp:0xE8});
def('TAY',{imp:0xA8});def('TYA',{imp:0x98});def('DEY',{imp:0x88});def('INY',{imp:0xC8});
def('ROL',{acc:0x2A,zp:0x26,zpx:0x36,abs:0x2E,absx:0x3E});
def('ROR',{acc:0x6A,zp:0x66,zpx:0x76,abs:0x6E,absx:0x7E});
def('RTI',{imp:0x40});def('RTS',{imp:0x60});
def('SBC',{imm:0xE9,zp:0xE5,zpx:0xF5,abs:0xED,absx:0xFD,absy:0xF9,indx:0xE1,indy:0xF1,zpind:0xF2});
def('STA',{zp:0x85,zpx:0x95,abs:0x8D,absx:0x9D,absy:0x99,indx:0x81,indy:0x91,zpind:0x92});
def('TXS',{imp:0x9A});def('TSX',{imp:0xBA});def('PHA',{imp:0x48});def('PLA',{imp:0x68});
def('PHP',{imp:0x08});def('PLP',{imp:0x28});
def('PHX',{imp:0xDA});def('PLX',{imp:0xFA});def('PHY',{imp:0x5A});def('PLY',{imp:0x7A});
def('STX',{zp:0x86,zpy:0x96,abs:0x8E});
def('STY',{zp:0x84,zpx:0x94,abs:0x8C});
def('STZ',{zp:0x64,zpx:0x74,abs:0x9C,absx:0x9E});
def('TRB',{zp:0x14,abs:0x1C});def('TSB',{zp:0x04,abs:0x0C});
def('WAI',{imp:0xCB});def('STP',{imp:0xDB});
for (let i = 0; i < 8; i++) {
  def('RMB' + i, {zp: 0x07 + i * 16}); def('SMB' + i, {zp: 0x87 + i * 16});
  def('BBR' + i, {zprel: 0x0F + i * 16}); def('BBS' + i, {zprel: 0x8F + i * 16});
}
const SIZE = {imp:1,acc:1,imm:2,zp:2,zpx:2,zpy:2,indx:2,indy:2,zpind:2,rel:2,abs:3,absx:3,absy:3,ind:3,absxind:3,zprel:3};

// ISO-8859-15 : caractère -> octet
const ISO15 = {'€':0xA4,'Š':0xA6,'š':0xA8,'Ž':0xB4,'ž':0xB8,'Œ':0xBC,'œ':0xBD,'Ÿ':0xBE};
function charCode(ch) {
  if (ISO15[ch] !== undefined) return ISO15[ch];
  const c = ch.codePointAt(0);
  if (c < 256) return c;
  if (ch === 'π') return 0xFF;
  throw new Error('caractère impossible en ISO-8859-15 : ' + ch);
}

class AsmError extends Error {}

function stripComment(line) {
  let q = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) { if (ch === q) q = null; continue; }
    if (ch === '"') { q = '"'; continue; }
    if (ch === "'") { if (line[i + 2] === "'") { i += 2; continue; } }
    if (ch === ';') return line.slice(0, i);
  }
  return line;
}

function splitTop(s, sep) {
  const out = []; let d = 0, cur = '', q = null;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { cur += ch; if (ch === q) q = null; continue; }
    if (ch === '"') { q = '"'; cur += ch; continue; }
    if (ch === "'" && s[i + 2] === "'") { cur += s.slice(i, i + 3); i += 2; continue; }
    if (ch === '(') d++; else if (ch === ')') d--;
    if (ch === sep && d === 0) { out.push(cur); cur = ''; } else cur += ch;
  }
  out.push(cur);
  return out;
}

// ---------------------------------------------------------------- expressions
function tokenize(s) {
  const t = []; let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) { i++; continue; }
    let m;
    if (ch === '$' && (m = /^\$[0-9A-Fa-f]+/.exec(s.slice(i)))) { t.push({k:'num', v:parseInt(m[0].slice(1), 16)}); i += m[0].length; continue; }
    if (ch === '%' && (m = /^%[01]+/.exec(s.slice(i)))) { t.push({k:'num', v:parseInt(m[0].slice(1), 2)}); i += m[0].length; continue; }
    if ((m = /^[0-9]+/.exec(s.slice(i)))) { t.push({k:'num', v:parseInt(m[0], 10)}); i += m[0].length; continue; }
    if (ch === "'" && s[i + 2] === "'") { t.push({k:'num', v:charCode(s[i + 1])}); i += 3; continue; }
    if ((m = /^[A-Za-z_.][A-Za-z0-9_.]*/.exec(s.slice(i)))) { t.push({k:'sym', v:m[0]}); i += m[0].length; continue; }
    if ((m = /^(<<|>>|[-+*\/%&|^~<>()])/.exec(s.slice(i)))) { t.push({k:'op', v:m[0]}); i += m[0].length; continue; }
    throw new AsmError('caractère inattendu dans l\'expression : ' + s);
  }
  return t;
}

class Unknown extends Error {}

function makeEval(asm) {
  return function evaluate(text) {
    const toks = tokenize(text); let p = 0;
    let unknown = false;
    const peek = () => toks[p] || {k:'end'};
    const isop = (v) => peek().k === 'op' && peek().v === v;
    function prim() {
      const t = toks[p++];
      if (!t) throw new AsmError('expression incomplète : ' + text);
      if (t.k === 'num') return t.v;
      if (t.k === 'sym') {
        const v = asm.lookup(t.v);
        if (v === undefined) { unknown = true; return 0; }
        return v;
      }
      if (t.k === 'op') {
        if (t.v === '*') return asm.pc;
        if (t.v === '(') { const v = or(); if (!isop(')')) throw new AsmError(') manquante : ' + text); p++; return v; }
        if (t.v === '-') return -unary();
        if (t.v === '~') return ~unary();
        if (t.v === '<') return unary() & 255;
        if (t.v === '>') return (unary() >> 8) & 255;
        if (t.v === '+') return unary();
      }
      throw new AsmError('expression : ' + text);
    }
    function unary() { return prim(); }
    function mul() { let a = unary(); while (isop('*') || isop('/') || isop('%')) { const o = toks[p++].v; const b = unary();
      if (o === '*') a = a * b; else if (o === '/') { if (b === 0) { if (!unknown) throw new AsmError('division par zéro'); a = 0; } else a = Math.trunc(a / b); } else a = a % b; } return a; }
    function add() { let a = mul(); while (isop('+') || isop('-')) { const o = toks[p++].v; const b = mul(); a = o === '+' ? a + b : a - b; } return a; }
    function shift() { let a = add(); while (isop('<<') || isop('>>')) { const o = toks[p++].v; const b = add(); a = o === '<<' ? a << b : a >> b; } return a; }
    function and() { let a = shift(); while (isop('&')) { p++; a &= shift(); } return a; }
    function xor() { let a = and(); while (isop('^')) { p++; a ^= and(); } return a; }
    function or() { let a = xor(); while (isop('|')) { p++; a |= xor(); } return a; }
    const v = or();
    if (p !== toks.length) throw new AsmError('reste dans l\'expression : ' + text);
    return {value: v, known: !unknown};
  };
}

// ---------------------------------------------------------------- assembleur
function assemble(files, options) {
  options = options || {};
  const asm = {pc: 0, syms: Object.create(null), pass: 1, inconnus: []};
  const errors = [];
  const listing = [];
  let image, used, sizes, sizeIdx, defined;
  asm.lookup = (name) => {
    if (name in defined) return defined[name];
    if (asm.pass === 2 && name in asm.syms) return asm.syms[name];
    if (asm.pass === 2) { asm.inconnus.push(name); return 0; }
    return undefined;
  };
  const evaluate = makeEval(asm);

  function setSym(name, v, where) {
    if (asm.pass === 2 && asm.syms[name] !== undefined && asm.syms[name] !== v && defined[name] === undefined && !asm.redef[name])
      throw new AsmError('erreur de phase sur ' + name);
    if (defined[name] !== undefined && defined[name] !== v) {
      asm.redef[name] = true;
    }
    defined[name] = v; asm.syms[name] = v;
  }

  function emit(b) {
    if (asm.pass === 2) {
      if (used[asm.pc & 0xFFFF] && asm.pc >= 0x200) asm.chevauche = asm.chevauche || (asm.pc & 0xFFFF);
      image[asm.pc & 0xFFFF] = b & 255; used[asm.pc & 0xFFFF] = 1;
    }
    asm.pc++;
  }

  function parseOperand(op, s) {
    s = s.trim();
    const modes = OPS[op];
    if (s === '' ) return modes.imp !== undefined ? {mode:'imp'} : {mode:'acc'};
    if (/^A$/i.test(s) && modes.acc !== undefined) return {mode:'acc'};
    if (s[0] === '#') return {mode:'imm', expr:s.slice(1)};
    if (modes.zprel !== undefined) { const p = splitTop(s, ','); return {mode:'zprel', expr:p[0], expr2:p[1]}; }
    let force = null;
    if (/^a:/i.test(s)) { force = 'abs'; s = s.slice(2).trim(); }
    if (s[0] === '(') {
      // trouver la parenthèse fermante correspondante
      let d = 0, k = -1;
      for (let i = 0; i < s.length; i++) { if (s[i] === '(') d++; else if (s[i] === ')') { d--; if (d === 0) { k = i; break; } } }
      const rest = s.slice(k + 1).trim();
      const inner = s.slice(1, k);
      if (rest === '' ) {
        const pi = splitTop(inner, ',');
        if (pi.length === 2 && /^X$/i.test(pi[1].trim())) return {mode: modes.absxind !== undefined ? 'absxind' : 'indx', expr: pi[0]};
        if (modes.ind !== undefined) return {mode:'ind', expr:inner};
        if (modes.zpind !== undefined) return {mode:'zpind', expr:inner};
      } else if (/^,\s*Y$/i.test(rest)) return {mode:'indy', expr:inner};
    }
    const parts = splitTop(s, ',');
    if (parts.length === 2) {
      const r = parts[1].trim().toUpperCase();
      if (r === 'X') return {mode:'x', expr:parts[0], force};
      if (r === 'Y') return {mode:'y', expr:parts[0], force};
    }
    if (modes.rel !== undefined) return {mode:'rel', expr:s};
    return {mode:'d', expr:s, force};
  }

  function instruction(op, operand) {
    const modes = OPS[op];
    const o = parseOperand(op, operand);
    const start = asm.pc;
    let ev = o.expr !== undefined ? evaluate(o.expr) : {value:0, known:true};
    let mode = o.mode;
    if (mode === 'd' || mode === 'x' || mode === 'y') {
      const zm = {d:'zp', x:'zpx', y:'zpy'}[mode], am = {d:'abs', x:'absx', y:'absy'}[mode];
      let zp;
      if (asm.pass === 1) {
        zp = !o.force && ev.known && ev.value >= 0 && ev.value < 256 && modes[zm] !== undefined;
        if (modes[am] === undefined && modes[zm] !== undefined) zp = true;
        sizes.push(zp);
      } else zp = sizes[sizeIdx++];
      mode = zp ? zm : am;
    }
    if (modes[mode] === undefined) throw new AsmError('mode d\'adressage impossible pour ' + op + ' ' + operand);
    emit(modes[mode]);
    const v = ev.value;
    switch (SIZE[mode]) {
      case 1: break;
      case 2:
        if (mode === 'rel') {
          const off = v - (start + 2);
          emit(off & 255);
          if (asm.pass === 2 && (off < -128 || off > 127)) throw new AsmError('branchement trop loin (' + off + ')');
        } else {
          emit(v);
          if (asm.pass === 2 && (v > 255 || v < -128) ) throw new AsmError('valeur sur un octet attendue : ' + operand);
        }
        break;
      case 3:
        if (mode === 'zprel') {
          emit(v);
          const t = evaluate(o.expr2).value; const off = t - (start + 3);
          emit(off & 255);
          if (asm.pass === 2 && (off < -128 || off > 127)) throw new AsmError('branchement trop loin');
        } else { emit(v & 255); emit((v >> 8) & 255); }
    }
  }

  function parseString(s) {
    s = s.trim();
    if (s[0] !== '"' || s[s.length - 1] !== '"') throw new AsmError('chaîne attendue : ' + s);
    return Array.from(s.slice(1, -1)).map(charCode);
  }

  function line(text, where) {
    let s = stripComment(text);
    if (!s.trim()) return;
    // étiquettes
    let m;
    while ((m = /^\s*([A-Za-z_.][A-Za-z0-9_.]*):/.exec(s))) {
      setSym(m[1], asm.pc, where);
      s = s.slice(m[0].length);
    }
    s = s.trim();
    if (!s) return;
    if ((m = /^\*\s*=\s*(.+)$/.exec(s))) { asm.pc = must(evaluate(m[1])); return; }
    if ((m = /^([A-Za-z_.][A-Za-z0-9_.]*)\s*=\s*(.+)$/.exec(s))) {
      const ev = evaluate(m[2]);
      if (ev.known) setSym(m[1], ev.value, where);
      else if (asm.pass === 2) throw new AsmError('valeur inconnue pour ' + m[1]);
      return;
    }
    m = /^(\.?[A-Za-z][A-Za-z0-9]*)\s*(.*)$/.exec(s);
    if (!m) throw new AsmError('ligne illisible : ' + s);
    const word = m[1].toUpperCase(), rest = m[2];
    switch (word) {
      case '.ORG': asm.pc = must(evaluate(rest)); return;
      case '.BYTE': case '.DB':
        for (const p of splitTop(rest, ',')) {
          const t = p.trim();
          if (t[0] === '"') parseString(t).forEach(emit);
          else { const v = evaluate(t).value; if (asm.pass === 2 && (v > 255 || v < -128)) throw new AsmError('octet hors limites : ' + t); emit(v); }
        }
        return;
      case '.WORD': case '.DW':
        for (const p of splitTop(rest, ',')) { const v = evaluate(p).value; emit(v & 255); emit((v >> 8) & 255); }
        return;
      case '.TEXT': parseString(rest).forEach(emit); return;
      case '.SHIFT': { const b = parseString(rest); b[b.length - 1] |= 0x80; b.forEach(emit); return; }
      case '.RES': { const p = splitTop(rest, ','); const n = must(evaluate(p[0]));
        if (p.length > 1) { const f = evaluate(p[1]).value; for (let i = 0; i < n; i++) emit(f); } else asm.pc += n; return; }
      case '.ALIGN': { const n = must(evaluate(rest)); while (asm.pc % n) emit(0); return; }
    }
    if (OPS[word]) { instruction(word, rest); return; }
    throw new AsmError('instruction inconnue : ' + m[1]);
  }

  function must(ev) {
    if (!ev.known) throw new AsmError('la valeur doit être connue dès la première passe');
    return ev.value;
  }

  for (let pass = 1; pass <= 2; pass++) {
    asm.pass = pass; asm.pc = 0; defined = Object.create(null); asm.redef = Object.create(null);
    if (pass === 1) sizes = [];
    else { sizeIdx = 0; image = new Uint8Array(65536); used = new Uint8Array(65536); }
    for (const f of files) {
      const lines = f.text.replace(/\r/g, '').split('\n');
      for (let i = 0; i < lines.length; i++) {
        asm.inconnus = [];
        asm.chevauche = 0;
        try {
          line(lines[i], f.name + ':' + (i + 1));
          if (asm.inconnus.length) throw new AsmError('symbole inconnu : ' + asm.inconnus[0]);
          if (asm.chevauche) throw new AsmError('code placé sur du code déjà assemblé, en $' + asm.chevauche.toString(16).toUpperCase());
        }
        catch (e) {
          if (!(e instanceof AsmError)) throw e;
          if (pass === 2 || /doit être connue|illisible|inconnue :/.test(e.message)) errors.push(f.name + ':' + (i + 1) + ' : ' + e.message);
        }
      }
    }
    if (errors.length) break;
  }
  return {image, used, symbols: asm.syms, errors};
}

const api = {assemble, OPS, charCode};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.Asm65 = api;

// ---------------------------------------------------------------- ligne de commande
if (typeof require !== 'undefined' && require.main === module) {
  const fs = require('fs');
  const args = process.argv.slice(2);
  let out = null, sym = null, range = null; const files = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-o') out = args[++i];
    else if (args[i] === '--sym') sym = args[++i];
    else if (args[i] === '--plage') range = args[++i].split('-').map(x => parseInt(x, 16));
    else files.push({name: args[i], text: fs.readFileSync(args[i], 'utf8')});
  }
  const r = assemble(files);
  if (r.errors.length) { r.errors.slice(0, 30).forEach(e => console.error(e)); process.exit(1); }
  if (out) {
    const data = range ? r.image.slice(range[0], range[1] + 1) : r.image;
    fs.writeFileSync(out, data);
  }
  if (sym) {
    const names = Object.keys(r.symbols).sort((a, b) => r.symbols[a] - r.symbols[b]);
    fs.writeFileSync(sym, names.map(n => n.padEnd(12) + ' $' + (r.symbols[n] & 0xFFFF).toString(16).toUpperCase().padStart(4, '0')).join('\n') + '\n');
  }
  console.log('assemblage réussi');
}
})(typeof window !== 'undefined' ? window : this);
