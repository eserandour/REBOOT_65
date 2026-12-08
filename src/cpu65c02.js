// cpu65c02.js — REBOOT 65
// Émulation du processeur 65C02 (jeu WDC complet : BBR/BBS/RMB/SMB, WAI, STP).
// © 2026 ENTROPIE, licence MIT.

(function (root) {
'use strict';

const C = 1, Z = 2, I = 4, D = 8, B = 16, U = 32, V = 64, N = 128;

// durée de base de chaque instruction (65C02)
const CYC = [
 7,6,2,1,5,3,5,5,3,2,2,1,6,4,6,5, 2,5,5,1,5,4,6,5,2,4,2,1,6,4,6,5,
 6,6,2,1,3,3,5,5,4,2,2,1,4,4,6,5, 2,5,5,1,4,4,6,5,2,4,2,1,4,4,6,5,
 6,6,2,1,3,3,5,5,3,2,2,1,3,4,6,5, 2,5,5,1,4,4,6,5,2,4,3,1,8,4,6,5,
 6,6,2,1,3,3,5,5,4,2,2,1,6,4,6,5, 2,5,5,1,4,4,6,5,2,4,4,1,6,4,6,5,
 3,6,2,1,3,3,3,5,2,2,2,1,4,4,4,5, 2,6,5,1,4,4,4,5,2,5,2,1,4,5,5,5,
 2,6,2,1,3,3,3,5,2,2,2,1,4,4,4,5, 2,5,5,1,4,4,4,5,2,4,2,1,4,4,4,5,
 2,6,2,1,3,3,5,5,2,2,2,3,4,4,6,5, 2,5,5,1,4,4,6,5,2,4,3,3,4,4,7,5,
 2,6,2,1,3,3,5,5,2,2,2,1,4,4,6,5, 2,5,5,1,4,4,6,5,2,4,4,1,4,4,7,5];

class CPU65C02 {
  constructor(read, write) {
    this.read = read; this.write = write;
    this.a = 0; this.x = 0; this.y = 0; this.s = 0xFD; this.p = U | I; this.pc = 0;
    this.cycles = 0; this.irqLine = false; this.nmiPending = false;
    this.waiting = false; this.stopped = false;
  }
  reset() {
    this.s = 0xFD; this.p = U | I; this.waiting = false; this.stopped = false;
    this.pc = this.read(0xFFFC) | (this.read(0xFFFD) << 8);
    this.cycles += 7;
  }
  // ---- outils
  rd16(a) { return this.read(a) | (this.read((a + 1) & 0xFFFF) << 8); }
  rd16zp(a) { return this.read(a & 0xFF) | (this.read((a + 1) & 0xFF) << 8); }
  push(v) { this.write(0x100 | this.s, v); this.s = (this.s - 1) & 0xFF; }
  pull() { this.s = (this.s + 1) & 0xFF; return this.read(0x100 | this.s); }
  nz(v) { this.p = (this.p & ~(N | Z)) | (v & N) | (v ? 0 : Z); return v; }
  fetch() { const v = this.read(this.pc); this.pc = (this.pc + 1) & 0xFFFF; return v; }
  fetch16() { const v = this.rd16(this.pc); this.pc = (this.pc + 2) & 0xFFFF; return v; }
  interrupt(vec, brk) {
    this.push(this.pc >> 8); this.push(this.pc & 0xFF);
    this.push((this.p | U | (brk ? B : 0)) & (brk ? 0xFF : ~B));
    this.p = (this.p | I) & ~D;
    this.pc = this.rd16(vec);
    this.cycles += 7;
  }
  adc(v) {
    const a = this.a, c = this.p & C;
    if (this.p & D) {
      let lo = (a & 0x0F) + (v & 0x0F) + c;
      let hi = (a & 0xF0) + (v & 0xF0);
      if (lo > 9) { lo += 6; }
      if (lo > 0x0F) hi += 0x10;
      const ov = (~(a ^ v) & (a ^ hi) & 0x80);
      if (hi > 0x90) hi += 0x60;
      this.p = (this.p & ~(C | V)) | (hi > 0xFF ? C : 0) | (ov ? V : 0);
      this.a = this.nz(((lo & 0x0F) | hi) & 0xFF);
      this.cycles++;
    } else {
      const r = a + v + c;
      this.p = (this.p & ~(C | V)) | (r > 0xFF ? C : 0) | ((~(a ^ v) & (a ^ r) & 0x80) ? V : 0);
      this.a = this.nz(r & 0xFF);
    }
  }
  sbc(v) {
    if (this.p & D) {
      const a = this.a, c = this.p & C;
      let lo = (a & 0x0F) - (v & 0x0F) - (1 - c);
      let hi = (a & 0xF0) - (v & 0xF0);
      if (lo < 0) { lo -= 6; hi -= 0x10; }
      if (hi < 0) hi -= 0x60;
      const r = a - v - (1 - c);
      this.p = (this.p & ~(C | V)) | (r >= 0 ? C : 0) | (((a ^ v) & (a ^ r) & 0x80) ? V : 0);
      this.a = this.nz(((lo & 0x0F) | hi) & 0xFF);
      this.cycles++;
    } else this.adc(v ^ 0xFF);
  }
  cmp(r, v) { const t = r - v; this.p = (this.p & ~C) | (t >= 0 ? C : 0); this.nz(t & 0xFF); }
  branch(cond) {
    const off = this.fetch();
    if (cond) {
      const t = (this.pc + (off < 128 ? off : off - 256)) & 0xFFFF;
      this.cycles += ((t ^ this.pc) & 0xFF00) ? 2 : 1;
      this.pc = t;
    }
  }
  // ---- adresses effectives
  zp() { return this.fetch(); }
  zpx() { return (this.fetch() + this.x) & 0xFF; }
  zpy() { return (this.fetch() + this.y) & 0xFF; }
  abs() { return this.fetch16(); }
  absx() { const b = this.fetch16(), a = (b + this.x) & 0xFFFF; if ((a ^ b) & 0xFF00) this.cycles++; return a; }
  absy() { const b = this.fetch16(), a = (b + this.y) & 0xFFFF; if ((a ^ b) & 0xFF00) this.cycles++; return a; }
  indx() { return this.rd16zp(this.fetch() + this.x); }
  indy() { const b = this.rd16zp(this.fetch()), a = (b + this.y) & 0xFFFF; if ((a ^ b) & 0xFF00) this.cycles++; return a; }
  zpi() { return this.rd16zp(this.fetch()); }
  // read-modify-write
  rmw(addr, f) { const v = f.call(this, this.read(addr)); this.write(addr, v); }
  asl(v) { this.p = (this.p & ~C) | (v >> 7); return this.nz((v << 1) & 0xFF); }
  lsr(v) { this.p = (this.p & ~C) | (v & 1); return this.nz(v >> 1); }
  rol(v) { const c = this.p & C; this.p = (this.p & ~C) | (v >> 7); return this.nz(((v << 1) | c) & 0xFF); }
  ror(v) { const c = this.p & C; this.p = (this.p & ~C) | (v & 1); return this.nz((v >> 1) | (c << 7)); }
  inc(v) { return this.nz((v + 1) & 0xFF); }
  dec(v) { return this.nz((v - 1) & 0xFF); }
  bit(v) { this.p = (this.p & ~(N | V | Z)) | (v & (N | V)) | ((this.a & v) ? 0 : Z); }

  // exécute au plus « budget » cycles ; renvoie les cycles consommés
  run(budget) {
    const start = this.cycles, end = start + budget;
    while (this.cycles < end) {
      if (this.nmiPending) { this.nmiPending = false; this.waiting = false; this.interrupt(0xFFFA, false); continue; }
      if (this.irqLine) {
        if (this.waiting) this.waiting = false;
        if (!(this.p & I)) { this.interrupt(0xFFFE, false); continue; }
      }
      if (this.waiting || this.stopped) { this.cycles = end; break; }
      this.step();
    }
    return this.cycles - start;
  }

  step() {
    const op = this.fetch();
    this.cycles += CYC[op];
    let a, v;
    switch (op) {
      // LDA
      case 0xA9: this.a = this.nz(this.fetch()); break;
      case 0xA5: this.a = this.nz(this.read(this.zp())); break;
      case 0xB5: this.a = this.nz(this.read(this.zpx())); break;
      case 0xAD: this.a = this.nz(this.read(this.abs())); break;
      case 0xBD: this.a = this.nz(this.read(this.absx())); break;
      case 0xB9: this.a = this.nz(this.read(this.absy())); break;
      case 0xA1: this.a = this.nz(this.read(this.indx())); break;
      case 0xB1: this.a = this.nz(this.read(this.indy())); break;
      case 0xB2: this.a = this.nz(this.read(this.zpi())); break;
      // LDX
      case 0xA2: this.x = this.nz(this.fetch()); break;
      case 0xA6: this.x = this.nz(this.read(this.zp())); break;
      case 0xB6: this.x = this.nz(this.read(this.zpy())); break;
      case 0xAE: this.x = this.nz(this.read(this.abs())); break;
      case 0xBE: this.x = this.nz(this.read(this.absy())); break;
      // LDY
      case 0xA0: this.y = this.nz(this.fetch()); break;
      case 0xA4: this.y = this.nz(this.read(this.zp())); break;
      case 0xB4: this.y = this.nz(this.read(this.zpx())); break;
      case 0xAC: this.y = this.nz(this.read(this.abs())); break;
      case 0xBC: this.y = this.nz(this.read(this.absx())); break;
      // STA
      case 0x85: this.write(this.zp(), this.a); break;
      case 0x95: this.write(this.zpx(), this.a); break;
      case 0x8D: this.write(this.abs(), this.a); break;
      case 0x9D: a = (this.fetch16() + this.x) & 0xFFFF; this.write(a, this.a); break;
      case 0x99: a = (this.fetch16() + this.y) & 0xFFFF; this.write(a, this.a); break;
      case 0x81: this.write(this.indx(), this.a); break;
      case 0x91: a = (this.rd16zp(this.fetch()) + this.y) & 0xFFFF; this.write(a, this.a); break;
      case 0x92: this.write(this.zpi(), this.a); break;
      // STX STY STZ
      case 0x86: this.write(this.zp(), this.x); break;
      case 0x96: this.write(this.zpy(), this.x); break;
      case 0x8E: this.write(this.abs(), this.x); break;
      case 0x84: this.write(this.zp(), this.y); break;
      case 0x94: this.write(this.zpx(), this.y); break;
      case 0x8C: this.write(this.abs(), this.y); break;
      case 0x64: this.write(this.zp(), 0); break;
      case 0x74: this.write(this.zpx(), 0); break;
      case 0x9C: this.write(this.abs(), 0); break;
      case 0x9E: a = (this.fetch16() + this.x) & 0xFFFF; this.write(a, 0); break;
      // transferts
      case 0xAA: this.x = this.nz(this.a); break;
      case 0x8A: this.a = this.nz(this.x); break;
      case 0xA8: this.y = this.nz(this.a); break;
      case 0x98: this.a = this.nz(this.y); break;
      case 0xBA: this.x = this.nz(this.s); break;
      case 0x9A: this.s = this.x; break;
      // pile
      case 0x48: this.push(this.a); break;
      case 0x68: this.a = this.nz(this.pull()); break;
      case 0x08: this.push(this.p | B | U); break;
      case 0x28: this.p = (this.pull() | U) & ~B; break;
      case 0xDA: this.push(this.x); break;
      case 0xFA: this.x = this.nz(this.pull()); break;
      case 0x5A: this.push(this.y); break;
      case 0x7A: this.y = this.nz(this.pull()); break;
      // logique
      case 0x29: this.a = this.nz(this.a & this.fetch()); break;
      case 0x25: this.a = this.nz(this.a & this.read(this.zp())); break;
      case 0x35: this.a = this.nz(this.a & this.read(this.zpx())); break;
      case 0x2D: this.a = this.nz(this.a & this.read(this.abs())); break;
      case 0x3D: this.a = this.nz(this.a & this.read(this.absx())); break;
      case 0x39: this.a = this.nz(this.a & this.read(this.absy())); break;
      case 0x21: this.a = this.nz(this.a & this.read(this.indx())); break;
      case 0x31: this.a = this.nz(this.a & this.read(this.indy())); break;
      case 0x32: this.a = this.nz(this.a & this.read(this.zpi())); break;
      case 0x09: this.a = this.nz(this.a | this.fetch()); break;
      case 0x05: this.a = this.nz(this.a | this.read(this.zp())); break;
      case 0x15: this.a = this.nz(this.a | this.read(this.zpx())); break;
      case 0x0D: this.a = this.nz(this.a | this.read(this.abs())); break;
      case 0x1D: this.a = this.nz(this.a | this.read(this.absx())); break;
      case 0x19: this.a = this.nz(this.a | this.read(this.absy())); break;
      case 0x01: this.a = this.nz(this.a | this.read(this.indx())); break;
      case 0x11: this.a = this.nz(this.a | this.read(this.indy())); break;
      case 0x12: this.a = this.nz(this.a | this.read(this.zpi())); break;
      case 0x49: this.a = this.nz(this.a ^ this.fetch()); break;
      case 0x45: this.a = this.nz(this.a ^ this.read(this.zp())); break;
      case 0x55: this.a = this.nz(this.a ^ this.read(this.zpx())); break;
      case 0x4D: this.a = this.nz(this.a ^ this.read(this.abs())); break;
      case 0x5D: this.a = this.nz(this.a ^ this.read(this.absx())); break;
      case 0x59: this.a = this.nz(this.a ^ this.read(this.absy())); break;
      case 0x41: this.a = this.nz(this.a ^ this.read(this.indx())); break;
      case 0x51: this.a = this.nz(this.a ^ this.read(this.indy())); break;
      case 0x52: this.a = this.nz(this.a ^ this.read(this.zpi())); break;
      // BIT
      case 0x89: v = this.fetch(); this.p = (this.p & ~Z) | ((this.a & v) ? 0 : Z); break;
      case 0x24: this.bit(this.read(this.zp())); break;
      case 0x34: this.bit(this.read(this.zpx())); break;
      case 0x2C: this.bit(this.read(this.abs())); break;
      case 0x3C: this.bit(this.read(this.absx())); break;
      // TRB TSB
      case 0x14: case 0x1C: case 0x04: case 0x0C:
        a = (op & 8) ? this.abs() : this.zp(); v = this.read(a);
        this.p = (this.p & ~Z) | ((this.a & v) ? 0 : Z);
        this.write(a, op & 0x10 ? v & ~this.a & 0xFF : v | this.a); break;
      // ADC SBC
      case 0x69: this.adc(this.fetch()); break;
      case 0x65: this.adc(this.read(this.zp())); break;
      case 0x75: this.adc(this.read(this.zpx())); break;
      case 0x6D: this.adc(this.read(this.abs())); break;
      case 0x7D: this.adc(this.read(this.absx())); break;
      case 0x79: this.adc(this.read(this.absy())); break;
      case 0x61: this.adc(this.read(this.indx())); break;
      case 0x71: this.adc(this.read(this.indy())); break;
      case 0x72: this.adc(this.read(this.zpi())); break;
      case 0xE9: this.sbc(this.fetch()); break;
      case 0xE5: this.sbc(this.read(this.zp())); break;
      case 0xF5: this.sbc(this.read(this.zpx())); break;
      case 0xED: this.sbc(this.read(this.abs())); break;
      case 0xFD: this.sbc(this.read(this.absx())); break;
      case 0xF9: this.sbc(this.read(this.absy())); break;
      case 0xE1: this.sbc(this.read(this.indx())); break;
      case 0xF1: this.sbc(this.read(this.indy())); break;
      case 0xF2: this.sbc(this.read(this.zpi())); break;
      // comparaisons
      case 0xC9: this.cmp(this.a, this.fetch()); break;
      case 0xC5: this.cmp(this.a, this.read(this.zp())); break;
      case 0xD5: this.cmp(this.a, this.read(this.zpx())); break;
      case 0xCD: this.cmp(this.a, this.read(this.abs())); break;
      case 0xDD: this.cmp(this.a, this.read(this.absx())); break;
      case 0xD9: this.cmp(this.a, this.read(this.absy())); break;
      case 0xC1: this.cmp(this.a, this.read(this.indx())); break;
      case 0xD1: this.cmp(this.a, this.read(this.indy())); break;
      case 0xD2: this.cmp(this.a, this.read(this.zpi())); break;
      case 0xE0: this.cmp(this.x, this.fetch()); break;
      case 0xE4: this.cmp(this.x, this.read(this.zp())); break;
      case 0xEC: this.cmp(this.x, this.read(this.abs())); break;
      case 0xC0: this.cmp(this.y, this.fetch()); break;
      case 0xC4: this.cmp(this.y, this.read(this.zp())); break;
      case 0xCC: this.cmp(this.y, this.read(this.abs())); break;
      // décalages, incréments
      case 0x0A: this.a = this.asl(this.a); break;
      case 0x06: this.rmw(this.zp(), this.asl); break;
      case 0x16: this.rmw(this.zpx(), this.asl); break;
      case 0x0E: this.rmw(this.abs(), this.asl); break;
      case 0x1E: this.rmw((this.fetch16() + this.x) & 0xFFFF, this.asl); break;
      case 0x4A: this.a = this.lsr(this.a); break;
      case 0x46: this.rmw(this.zp(), this.lsr); break;
      case 0x56: this.rmw(this.zpx(), this.lsr); break;
      case 0x4E: this.rmw(this.abs(), this.lsr); break;
      case 0x5E: this.rmw((this.fetch16() + this.x) & 0xFFFF, this.lsr); break;
      case 0x2A: this.a = this.rol(this.a); break;
      case 0x26: this.rmw(this.zp(), this.rol); break;
      case 0x36: this.rmw(this.zpx(), this.rol); break;
      case 0x2E: this.rmw(this.abs(), this.rol); break;
      case 0x3E: this.rmw((this.fetch16() + this.x) & 0xFFFF, this.rol); break;
      case 0x6A: this.a = this.ror(this.a); break;
      case 0x66: this.rmw(this.zp(), this.ror); break;
      case 0x76: this.rmw(this.zpx(), this.ror); break;
      case 0x6E: this.rmw(this.abs(), this.ror); break;
      case 0x7E: this.rmw((this.fetch16() + this.x) & 0xFFFF, this.ror); break;
      case 0x1A: this.a = this.inc(this.a); break;
      case 0xE6: this.rmw(this.zp(), this.inc); break;
      case 0xF6: this.rmw(this.zpx(), this.inc); break;
      case 0xEE: this.rmw(this.abs(), this.inc); break;
      case 0xFE: this.rmw((this.fetch16() + this.x) & 0xFFFF, this.inc); break;
      case 0x3A: this.a = this.dec(this.a); break;
      case 0xC6: this.rmw(this.zp(), this.dec); break;
      case 0xD6: this.rmw(this.zpx(), this.dec); break;
      case 0xCE: this.rmw(this.abs(), this.dec); break;
      case 0xDE: this.rmw((this.fetch16() + this.x) & 0xFFFF, this.dec); break;
      case 0xE8: this.x = this.nz((this.x + 1) & 0xFF); break;
      case 0xCA: this.x = this.nz((this.x - 1) & 0xFF); break;
      case 0xC8: this.y = this.nz((this.y + 1) & 0xFF); break;
      case 0x88: this.y = this.nz((this.y - 1) & 0xFF); break;
      // sauts
      case 0x4C: this.pc = this.fetch16(); break;
      case 0x6C: this.pc = this.rd16(this.fetch16()); break;
      case 0x7C: this.pc = this.rd16((this.fetch16() + this.x) & 0xFFFF); break;
      case 0x20: a = this.fetch16(); v = (this.pc - 1) & 0xFFFF; this.push(v >> 8); this.push(v & 0xFF); this.pc = a; break;
      case 0x60: this.pc = ((this.pull() | (this.pull() << 8)) + 1) & 0xFFFF; break;
      case 0x40: this.p = (this.pull() | U) & ~B; this.pc = this.pull() | (this.pull() << 8); break;
      case 0x00: this.pc = (this.pc + 1) & 0xFFFF; this.cycles -= 7; this.interrupt(0xFFFE, true); break;
      // branchements
      case 0x10: this.branch(!(this.p & N)); break;
      case 0x30: this.branch(this.p & N); break;
      case 0x50: this.branch(!(this.p & V)); break;
      case 0x70: this.branch(this.p & V); break;
      case 0x90: this.branch(!(this.p & C)); break;
      case 0xB0: this.branch(this.p & C); break;
      case 0xD0: this.branch(!(this.p & Z)); break;
      case 0xF0: this.branch(this.p & Z); break;
      case 0x80: this.branch(true); break;
      // drapeaux
      case 0x18: this.p &= ~C; break;
      case 0x38: this.p |= C; break;
      case 0x58: this.p &= ~I; break;
      case 0x78: this.p |= I; break;
      case 0xB8: this.p &= ~V; break;
      case 0xD8: this.p &= ~D; break;
      case 0xF8: this.p |= D; break;
      case 0xEA: break;
      case 0xCB: this.waiting = true; break;    // WAI
      case 0xDB: this.stopped = true; break;    // STP
      default:
        if ((op & 0x0F) === 0x07) {            // RMB / SMB
          a = this.zp(); v = this.read(a); const bitn = (op >> 4) & 7;
          this.write(a, op & 0x80 ? v | (1 << bitn) : v & ~(1 << bitn));
        } else if ((op & 0x0F) === 0x0F) {     // BBR / BBS
          a = this.zp(); v = this.read(a); const bitn = (op >> 4) & 7;
          const set = (v >> bitn) & 1;
          this.branch(op & 0x80 ? set : !set);
        } else {
          // NOP du 65C02 : longueur 1, 2 ou 3 octets
          const lo = op & 0x0F;
          if (lo === 0x02) this.pc = (this.pc + 1) & 0xFFFF;
          else if (op === 0x44) this.pc = (this.pc + 1) & 0xFFFF;
          else if (op === 0x54 || op === 0xD4 || op === 0xF4) this.pc = (this.pc + 1) & 0xFFFF;
          else if (op === 0x5C || op === 0xDC || op === 0xFC) this.pc = (this.pc + 2) & 0xFFFF;
        }
    }
  }
}

if (typeof module !== 'undefined' && module.exports) module.exports = {CPU65C02};
else root.CPU65C02 = CPU65C02;
})(typeof window !== 'undefined' ? window : this);
