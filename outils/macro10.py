#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
macro10.py — REBOOT 65
Assembleur minimal compatible avec le sous-ensemble MACRO-10 utilisé par
m6502.asm (Microsoft BASIC for 6502, v1.1, licence MIT).

Il fait deux choses :
  1. il assemble m6502.asm pour une configuration donnée (REALIO=3,
     variante Commodore, qui sert de base à REBOOT 65) et produit une image
     binaire de 64 Ko ;
  2. il écrit en même temps une traduction du source en syntaxe 6502
     moderne (basic_origine.s), conditions résolues, macros développées,
     commentaires d'origine conservés.

On vérifie ensuite que asm65.js, assemblant basic_origine.s, redonne
exactement les mêmes octets que cet assembleur (outils/verifier.js).

Usage : python3 macro10.py m6502.asm sortie.bin basic_origine.s [SYM=val ...]
"""
import re, sys

SYMCH = 'A-Z0-9.$%'
MARK = re.compile(r'\x01(\d+)\x02')

# ---------------------------------------------------------------- opcodes 6502
OPS = {
 'ADC': {'imm':0x69,'zp':0x65,'zpx':0x75,'abs':0x6D,'absx':0x7D,'absy':0x79,'indx':0x61,'indy':0x71},
 'AND': {'imm':0x29,'zp':0x25,'zpx':0x35,'abs':0x2D,'absx':0x3D,'absy':0x39,'indx':0x21,'indy':0x31},
 'ASL': {'acc':0x0A,'zp':0x06,'zpx':0x16,'abs':0x0E,'absx':0x1E},
 'BIT': {'zp':0x24,'abs':0x2C},
 'BPL': {'rel':0x10},'BMI': {'rel':0x30},'BVC': {'rel':0x50},'BVS': {'rel':0x70},
 'BCC': {'rel':0x90},'BCS': {'rel':0xB0},'BNE': {'rel':0xD0},'BEQ': {'rel':0xF0},
 'BRK': {'imp':0x00},
 'CMP': {'imm':0xC9,'zp':0xC5,'zpx':0xD5,'abs':0xCD,'absx':0xDD,'absy':0xD9,'indx':0xC1,'indy':0xD1},
 'CPX': {'imm':0xE0,'zp':0xE4,'abs':0xEC},
 'CPY': {'imm':0xC0,'zp':0xC4,'abs':0xCC},
 'DEC': {'zp':0xC6,'zpx':0xD6,'abs':0xCE,'absx':0xDE},
 'EOR': {'imm':0x49,'zp':0x45,'zpx':0x55,'abs':0x4D,'absx':0x5D,'absy':0x59,'indx':0x41,'indy':0x51},
 'CLC': {'imp':0x18},'SEC': {'imp':0x38},'CLI': {'imp':0x58},'SEI': {'imp':0x78},
 'CLV': {'imp':0xB8},'CLD': {'imp':0xD8},'SED': {'imp':0xF8},
 'INC': {'zp':0xE6,'zpx':0xF6,'abs':0xEE,'absx':0xFE},
 'JMP': {'abs':0x4C,'ind':0x6C},
 'JSR': {'abs':0x20},
 'LDA': {'imm':0xA9,'zp':0xA5,'zpx':0xB5,'abs':0xAD,'absx':0xBD,'absy':0xB9,'indx':0xA1,'indy':0xB1},
 'LDX': {'imm':0xA2,'zp':0xA6,'zpy':0xB6,'abs':0xAE,'absy':0xBE},
 'LDY': {'imm':0xA0,'zp':0xA4,'zpx':0xB4,'abs':0xAC,'absx':0xBC},
 'LSR': {'acc':0x4A,'zp':0x46,'zpx':0x56,'abs':0x4E,'absx':0x5E},
 'NOP': {'imp':0xEA},
 'ORA': {'imm':0x09,'zp':0x05,'zpx':0x15,'abs':0x0D,'absx':0x1D,'absy':0x19,'indx':0x01,'indy':0x11},
 'TAX': {'imp':0xAA},'TXA': {'imp':0x8A},'DEX': {'imp':0xCA},'INX': {'imp':0xE8},
 'TAY': {'imp':0xA8},'TYA': {'imp':0x98},'DEY': {'imp':0x88},'INY': {'imp':0xC8},
 'ROL': {'acc':0x2A,'zp':0x26,'zpx':0x36,'abs':0x2E,'absx':0x3E},
 'ROR': {'acc':0x6A,'zp':0x66,'zpx':0x76,'abs':0x6E,'absx':0x7E},
 'RTI': {'imp':0x40},'RTS': {'imp':0x60},
 'SBC': {'imm':0xE9,'zp':0xE5,'zpx':0xF5,'abs':0xED,'absx':0xFD,'absy':0xF9,'indx':0xE1,'indy':0xF1},
 'STA': {'zp':0x85,'zpx':0x95,'abs':0x8D,'absx':0x9D,'absy':0x99,'indx':0x81,'indy':0x91},
 'TXS': {'imp':0x9A},'TSX': {'imp':0xBA},'PHA': {'imp':0x48},'PLA': {'imp':0x68},
 'PHP': {'imp':0x08},'PLP': {'imp':0x28},
 'STX': {'zp':0x86,'zpy':0x96,'abs':0x8E},
 'STY': {'zp':0x84,'zpx':0x94,'abs':0x8C},
}

def opcode_name(word):
    """Traduit un mnémonique M6502.UNV (LDAI, LDADY, JMPD...) -> (base, forme)."""
    if word in OPS: return word, ''
    if len(word) == 4 and word.endswith('I') and word[:3] in OPS: return word[:3], 'I'
    if len(word) == 5 and word.endswith('DY') and word[:3] in OPS: return word[:3], 'DY'
    if len(word) == 5 and word.endswith('DX') and word[:3] in OPS: return word[:3], 'DX'
    if word == 'JMPD': return 'JMP', 'D'
    return None

class AsmError(Exception): pass

def mname(n):
    return n.replace('$', 'S_').replace('.', '_').replace('%', 'P_')

def canon(name):
    """MACRO-10 : seuls les 6 premiers caractères d'un symbole comptent."""
    return name[:6]

# ---------------------------------------------------------------- expressions
class Unknown(Exception): pass

TOK = re.compile(r'\s*(?:(\^[OoDdBb])|(\d+\.?)|("[^"]*")|([A-Z.$%][A-Z0-9.$%]*)|(\^!|[-+*/&!<>()]))')

class Expr:
    def __init__(self, asm, text):
        self.asm = asm
        self.text = MARK.sub('', text).strip()
        self.toks = []
        s = self.text; i = 0
        while i < len(s):
            if s[i].isspace(): i += 1; continue
            m = TOK.match(s, i)
            if not m or m.end() == i: raise AsmError('expression illisible: %r' % s)
            g = m.groups()
            if g[0]:   # ^O ^D ^B suivi d'un nombre
                m2 = re.match(r'\s*(\d+)', s[m.end():])
                if not m2: raise AsmError('nombre attendu: %r' % s)
                rad = {'O':8,'D':10,'B':2}[g[0][1].upper()]
                self.toks.append(('num', int(m2.group(1), rad), rad))
                i = m.end() + m2.end(); continue
            if g[1]:
                t = g[1]
                if t.endswith('.'): self.toks.append(('num', int(t[:-1]), 10))
                else:
                    r = asm.radix
                    try: v = int(t, r)
                    except ValueError: v = int(t, 10); r = 10
                    self.toks.append(('num', v, r))
            elif g[2]:
                self.toks.append(('str', g[2][1:-1]))
            elif g[3]:
                if g[3] == '.': self.toks.append(('pc',))
                else: self.toks.append(('sym', g[3]))
            else:
                self.toks.append(('op', g[4]))
            i = m.end()
        self.p = 0
        self.ast = self.parse_add()
        if self.p != len(self.toks): raise AsmError('reste dans expression: %r' % s)

    def peek(self):
        return self.toks[self.p] if self.p < len(self.toks) else ('end',)
    def take(self):
        t = self.peek(); self.p += 1; return t
    # MACRO-10 : unaire > & ! > * / > + -
    def parse_add(self):
        a = self.parse_mul()
        while self.peek()[0] == 'op' and self.peek()[1] in '+-':
            op = self.take()[1]; b = self.parse_mul(); a = ('bin', op, a, b)
        return a
    def parse_mul(self):
        a = self.parse_log()
        while self.peek()[0] == 'op' and self.peek()[1] in '*/':
            op = self.take()[1]; b = self.parse_log(); a = ('bin', op, a, b)
        return a
    def parse_log(self):
        a = self.parse_un()
        while self.peek()[0] == 'op' and self.peek()[1] in ('&', '!', '^!'):
            op = self.take()[1]; b = self.parse_un(); a = ('bin', op, a, b)
        return a
    def parse_un(self):
        t = self.peek()
        if t[0] == 'op' and t[1] in '+-':
            self.take(); a = self.parse_un()
            return a if t[1] == '+' else ('neg', a)
        if t[0] == 'op' and t[1] in '<(':
            self.take(); a = self.parse_add()
            c = self.take()
            if c != ('op', '>' if t[1] == '<' else ')'): raise AsmError('crochet: %r' % self.text)
            return ('grp', a)
        self.take()
        if t[0] in ('num', 'sym', 'str', 'pc'): return t
        raise AsmError('expression: %r' % self.text)

    def value(self, strict=False):
        return self.asm.eval_ast(self.ast, strict)

# ---------------------------------------------------------------- utilitaires texte
def split_top(s, sep=','):
    """Découpe aux séparateurs de niveau 0 (hors < > et ( ))."""
    out = []; depth = 0; cur = ''
    for ch in s:
        if ch in '<(':
            depth += 1
        elif ch in '>)':
            depth -= 1
        if ch == sep and depth == 0:
            out.append(cur); cur = ''
        else:
            cur += ch
    out.append(cur)
    return out

def bracket_body(s):
    """s commence par '<' : renvoie (contenu, reste)."""
    s = s.lstrip()
    if not s.startswith('<'): raise AsmError('< attendu: %r' % s[:40])
    depth = 0
    for i, ch in enumerate(s):
        if ch == '<': depth += 1
        elif ch == '>':
            depth -= 1
            if depth == 0: return s[1:i], s[i+1:]
    raise AsmError('> manquant')

def split_statements(text):
    out = []; depth = 0; cur = ''
    for ch in text:
        if ch == '<': depth += 1
        elif ch == '>': depth -= 1
        if ch == '\n' and depth <= 0:
            out.append(cur); cur = ''; depth = 0
        else:
            cur += ch
    if cur.strip(): out.append(cur)
    return out

def top_markers(s):
    """Retire les marqueurs de ligne de niveau 0, garde ceux des corps <...>."""
    lines = []; out = ''; depth = 0; i = 0
    while i < len(s):
        ch = s[i]
        if ch == '\x01':
            j = s.index('\x02', i)
            if depth == 0: lines.append(int(s[i+1:j]))
            else: out += s[i:j+1]
            i = j + 1; continue
        if ch == '<': depth += 1
        elif ch == '>': depth -= 1
        out += ch; i += 1
    return lines, out

# ---------------------------------------------------------------- assembleur
class Asm:
    def __init__(self, src, overrides):
        self.overrides = overrides
        self.comments = {}
        self.text = self.prepare(src)

    def prepare(self, src):
        lines = src.replace('\r', '').split('\n')
        out = []
        in_comment = None
        for n, line in enumerate(lines, 1):
            if in_comment:
                k = line.find(in_comment)
                self.comments[n] = ('full', line[:k] if k >= 0 else line)
                if k >= 0: in_comment = None
                out.append('\x01%d\x02' % n)
                continue
            st = line.strip()
            if st.upper().startswith('COMMENT'):
                d = st[7:].strip()[:1]
                rest = st[7:].strip()[1:]
                self.comments[n] = ('full', ';' + rest)
                if d not in rest: in_comment = d
                out.append('\x01%d\x02' % n)
                continue
            # séparer le commentaire (';' hors guillemets)
            q = False; k = -1
            for i, ch in enumerate(line):
                if ch == '"': q = not q
                elif ch == ';' and not q: k = i; break
            code, com = (line, '') if k < 0 else (line[:k], line[k+1:])
            if com.strip():
                self.comments[n] = ('full' if not code.strip() else 'eol', com.rstrip())
            # le code est mis en majuscules hors chaînes
            parts = re.split(r'("[^"]*")', code)
            code = ''.join(p if p.startswith('"') else p.upper() for p in parts)
            out.append('\x01%d\x02' % n + code)
        return '\n'.join(out)

    # ------------------------------------------------ symboles
    def setsym(self, name, value, label=False):
        name = canon(name)
        if label:
            if self.pass_ == 2 and self.labels.get(name) not in (None, value):
                raise AsmError('erreur de phase sur %s: %s/%s' % (name, self.labels[name], value))
            self.labels[name] = value
        self.sym[name] = value
        self.defined.add(name)
        if self.pass_ == 1 and not label:
            self.assigncount[name] = self.assigncount.get(name, 0) + 1

    def getsym(self, name, strict):
        name = canon(name)
        if name in ('A', 'X', 'Y'): raise AsmError('registre dans une expression')
        if name in self.defined: return self.sym[name]
        if self.pass_ == 2 and name in self.sym: return self.sym[name]
        if strict or self.pass_ == 2: raise AsmError('symbole inconnu: ' + name)
        raise Unknown(name)

    def eval_ast(self, a, strict=False):
        k = a[0]
        if k == 'num': return a[1]
        if k == 'pc': return self.pc
        if k == 'str':
            v = 0
            for ch in a[1]: v = (v << 7) | ord(ch)
            return v
        if k == 'sym': return self.getsym(a[1], strict)
        if k == 'grp': return self.eval_ast(a[1], strict)
        if k == 'neg': return -self.eval_ast(a[1], strict)
        x = self.eval_ast(a[2], strict); y = self.eval_ast(a[3], strict)
        op = a[1]
        if op == '+': return x + y
        if op == '-': return x - y
        if op == '*': return x * y
        if op == '/':
            if y == 0: raise AsmError('division par zéro')
            q = abs(x) // abs(y)
            return q if (x >= 0) == (y >= 0) else -q
        M = (1 << 36) - 1
        if op == '&': return (x & M) & (y & M)
        if op == '!': return (x & M) | (y & M)
        if op == '^!': return (x & M) ^ (y & M)
        raise AsmError('opérateur ' + op)

    def val(self, e):
        try: return e.value()
        except Unknown:
            if self.pass_ == 1: return 0
            raise

    def ev(self, text, strict=False):
        return Expr(self, text).value(strict)

    # ------------------------------------------------ traduction moderne
    def is_var(self, name):
        name = canon(name)
        return self.assigncount.get(name, 0) > 1 or name in self.overrides

    def fmt(self, a, top=True):
        k = a[0]
        if k == 'num':
            v = a[1]
            if len(a) > 2 and a[2] == 10 or v < 10: return str(v)
            return '$%X' % v
        if k == 'pc': return '*'
        if k == 'str':
            if len(a[1]) == 1:
                c = a[1]
                return "'%s'" % c if c not in "'\\" else str(ord(c))
            return str(self.eval_ast(a))
        if k == 'sym':
            n = canon(a[1])
            if self.is_var(n):
                v = self.sym[n]
                return str(v) if v < 10 or v > -10 and v < 0 else ('$%X' % v if v >= 0 else str(v))
            return mname(n)
        if k == 'grp': return self.fmt(a[1], top)
        if k == 'neg':
            s = self.fmt(a[1], False)
            return '-' + s
        op, x, y = a[1], a[2], a[3]
        # octet bas / haut
        yy = y[1] if y[0] == 'grp' else y
        if op == '&' and yy[0] == 'num' and yy[1] == 255:
            return '<' + self.wrap(x)
        if op == '/' and yy[0] == 'num' and yy[1] == 256:
            return '>' + self.wrap(x)
        o = {'!': '|', '^!': '^'}.get(op, op)
        s = '%s%s%s' % (self.wrap(x), o, self.wrap(y))
        return s if top else '(' + s + ')'

    def wrap(self, a):
        while a[0] == 'grp': a = a[1]
        if a[0] in ('num', 'sym', 'pc', 'str'): return self.fmt(a, False)
        if a[0] == 'neg': return '(' + self.fmt(a, True) + ')'
        s = self.fmt(a, True)
        if s.startswith('<') or s.startswith('>'):
            return '(' + s + ')'
        return '(' + s + ')'

    def out(self, line):
        if self.pass_ == 2: self.lines.append(line)

    def emit_line(self, code, com):
        if com is not None:
            self.out(('%-32s;%s' % ('\t' + code, com)) if code else ';' + com)
        else:
            self.out('\t' + code)

    def take_comment(self):
        c = self.pending; self.pending = None; return c

    # ------------------------------------------------ émission
    def byte(self, v):
        if self.pass_ == 2:
            if not (-256 <= v <= 255) and not (v >> 8 == 0o1000 >> 8):
                self.warnings.append('octet hors limites %d à $%04X' % (v, self.pc))
            self.img[self.pc & 0xFFFF] = v & 0xFF
            self.used[self.pc & 0xFFFF] = 1
        self.pc += 1

    # ------------------------------------------------ passe
    def run(self, pass_):
        self.pass_ = pass_
        self.pc = 0
        self.radix = 10
        self.macros = {}
        self.defined = set()
        if pass_ == 1:
            self.sym = {}; self.labels = {}; self.assigncount = {}
            self.zpdec = []
        else:
            self.zpidx = 0
            self.img = bytearray(65536); self.used = bytearray(65536)
            self.lines = []; self.warnings = []
        self.pending = None
        self.gensym = 0
        self.process(self.text)

    def process(self, text, depth=0):
        if depth > 60: raise AsmError('imbrication trop profonde')
        for st in split_statements(text):
            self.statement(st, depth)

    def statement(self, st, depth):
        lines, s = top_markers(st)
        for n in lines:
            c = self.comments.get(n)
            if c:
                if c[0] == 'full': self.out(';' + c[1]) if self.pass_ == 2 else None
                else: self.pending = c[1]
        s = s.strip()
        if not s: return
        try:
            self.statement2(s, depth)
        except Unknown:
            raise AsmError('symbole indéfini en passe 1 dans: ' + s)

    def statement2(self, s, depth):
        # étiquettes
        while True:
            m = re.match(r'([%s]+)(::?)!?\s*' % SYMCH, s)
            if not m or m.group(1)[0].isdigit(): break
            name = canon(m.group(1))
            self.setsym(name, self.pc, label=True)
            self.out(mname(name) + ':')
            s = s[m.end():]
            if not s.strip():
                if self.pending: self.out(';' + self.take_comment())
                return
        # affectation
        m = re.match(r'([%s]+)\s*==?\s*(.*)$' % SYMCH, s, re.S)
        if m and not m.group(1)[0].isdigit():
            name = canon(m.group(1))
            if name in self.overrides:
                v = self.overrides[name]; ast = ('num', v, 10)
            else:
                e = Expr(self, m.group(2)); v = e.value(); ast = e.ast
            self.setsym(name, v)
            if self.is_var(name): self.pending = None
            if not self.is_var(name) or self.pass_ == 1:
                if self.pass_ == 2 and not self.is_var(name):
                    self.emit_line('%s = %s' % (mname(name), self.fmt(ast)), self.take_comment())
            return
        m = re.match(r'([%s]+)' % SYMCH, s)
        word = m.group(1) if m else ''
        rest = s[len(word):]
        w = word
        if w and not w[0].isdigit():
            if w in ('IFE', 'IFN', 'IFG', 'IFL', 'IFGE', 'IFLE'):
                parts = split_top(rest, ',')
                cond = parts[0]
                body = ','.join(parts[1:])
                inner, after = bracket_body(body)
                v = self.ev(cond, strict=True)
                ok = {'IFE': v == 0, 'IFN': v != 0, 'IFG': v > 0, 'IFL': v < 0,
                      'IFGE': v >= 0, 'IFLE': v <= 0}[w]
                if ok: self.process(inner, depth + 1)
                else: self.pending = None
                if after.strip(): self.statement(after, depth)
                return
            if w in ('IF1', 'IF2'):
                inner, after = bracket_body(rest.lstrip().lstrip(','))
                if (w == 'IF1') == (self.pass_ == 1):
                    if 'PRINTX' not in inner and 'PURGE' not in inner:
                        self.process(inner, depth + 1)
                return
            if w in ('IFDEF', 'IFNDEF'):
                parts = split_top(rest, ',')
                name = canon(parts[0].strip())
                inner, _ = bracket_body(','.join(parts[1:]))
                d = name in self.defined or (self.pass_ == 2 and name in self.sym)
                if d == (w == 'IFDEF'): self.process(inner, depth + 1)
                return
            if w == 'DEFINE':
                m2 = re.match(r'\s*([%s]+)\s*(\(([^)]*)\))?\s*,\s*' % SYMCH, rest)
                name = m2.group(1)
                params = [p.strip() for p in m2.group(3).split(',')] if m2.group(3) else []
                inner, _ = bracket_body(rest[m2.end():])
                if name not in ('DT',):
                    self.macros[name] = (params, MARK.sub('', inner))
                return
            if w == 'REPEAT':
                parts = split_top(rest, ',')
                n = self.ev(parts[0], strict=True)
                inner, _ = bracket_body(','.join(parts[1:]))
                for _ in range(n): self.process(inner, depth + 1)
                return
            if w == 'RADIX':
                self.radix = int(rest.strip(), 10); return
            if w == 'ORG':
                e = Expr(self, rest); self.pc = e.value(strict=True)
                self.emit_line('* = %s' % self.fmt(e.ast), self.take_comment()); return
            if w == 'BLOCK':
                e = Expr(self, rest); n = e.value(strict=True)
                self.emit_line('.res %s' % self.fmt(e.ast), self.take_comment())
                self.pc += n; return
            if w == 'SUBTTL':
                self.out(''); self.out(';' + '=' * 60); self.out('; ' + MARK.sub('', rest).strip()); self.out(';' + '=' * 60)
                return
            if w in ('PAGE', 'TITLE', 'SEARCH', 'SALL', 'XLIST', 'LIST', '.XCREF', '.CREF',
                     'PRINTX', 'PURGE', 'END'):
                return
            if w == 'XWD':
                parts = split_top(rest, ',')
                e = Expr(self, parts[1]); v = self.val(e)
                self.byte(v)
                self.emit_line('.byte %s' % self.fmt(e.ast), self.take_comment()); return
            if w == 'EXP':
                vals = []
                for p in split_top(rest, ','):
                    e = Expr(self, p); self.byte(self.val(e)); vals.append(self.fmt(e.ast))
                self.emit_line('.byte ' + ', '.join(vals), self.take_comment()); return
            if w == 'ADR':
                t = rest.strip()
                if t.startswith('('): t = t[1:t.rindex(')')]
                e = Expr(self, t)
                try: v = e.value()
                except Unknown: v = 0
                self.byte(v & 0xFF); self.byte((v >> 8) & 0xFF)
                self.emit_line('.word %s' % self.fmt(e.ast), self.take_comment()); return
            if w in ('DT', 'DC'):
                t = rest.strip()
                if t.startswith('('): t = t[1:t.rindex(')')].strip()
                if not (t.startswith('"') and t.endswith('"')): raise AsmError('chaîne: ' + t)
                txt = t[1:-1]
                for i, ch in enumerate(txt):
                    c = ord(ch)
                    if w == 'DC' and i == len(txt) - 1: c |= 0x80
                    self.byte(c)
                self.emit_line('%s "%s"' % ('.text' if w == 'DT' else '.shift', txt), self.take_comment())
                return
            op = opcode_name(w)
            if op and w not in self.macros:
                self.instruction(op, rest); return
            if w in self.macros:
                self.macro_call(w, rest, depth); return
            if w in ('HRLI', 'TJSR', 'HRRZ', 'JRST', 'IRPC', 'IFDIF', 'IFIDN'):
                raise AsmError('directive non prise en charge: ' + w)
        # donnée : expression(s) seule(s)
        vals = []
        for p in split_top(s, ','):
            e = Expr(self, p)
            try: v = e.value()
            except Unknown: v = 0
            self.byte(v); vals.append(self.fmt(e.ast))
        self.emit_line('.byte ' + ', '.join(vals), self.take_comment())

    def macro_call(self, name, rest, depth):
        params, body = self.macros[name]
        t = rest.strip()
        if t.startswith('(') and ')' in t:
            # appel avec parenthèses : NAME(arg)
            d = 0
            for i, ch in enumerate(t):
                if ch == '(': d += 1
                elif ch == ')':
                    d -= 1
                    if d == 0: break
            argtext = t[1:i]
        else:
            argtext = t
        args = [a.strip() for a in split_top(MARK.sub('', argtext), ',')] if argtext.strip() else []
        args = [a[1:-1] if a.startswith('<') and bracket_body(a)[1].strip() == '' else a for a in args]
        sub = {}
        for i, p in enumerate(params):
            if p.startswith('%'):
                self.gensym += 1; sub[p] = '..%04d' % self.gensym
            else:
                sub[p] = args[i] if i < len(args) else ''
        if sub:
            pat = re.compile(r'(?<![%s])(%s)(?![%s])' % (SYMCH, '|'.join(re.escape(p) for p in sub), SYMCH))
            body = pat.sub(lambda m: sub[m.group(1)], body)
        com = self.take_comment()
        src = (name + ' ' + MARK.sub('', rest).strip()).strip()
        self.pending = src + ('  ' + com.strip() if com else '')
        if self.pending and not self.pending.startswith(' '): self.pending = ' ' + self.pending
        self.process(body, depth + 1)
        if self.pending:   # macro sans instruction émise
            self.out(';' + self.take_comment())

    def instruction(self, op, rest):
        base, suf = op
        modes = OPS[base]
        t = MARK.sub('', rest).strip()
        parts = [p.strip() for p in split_top(t, ',')] if t else []
        while parts and parts[-1] == '': parts.pop()
        start = self.pc
        com = self.take_comment()
        if not parts:
            if 'imp' in modes: self.byte(modes['imp']); self.emit_line(base, com); return
            if 'acc' in modes: self.byte(modes['acc']); self.emit_line(base + ' A', com); return
            raise AsmError('opérande manquant: ' + base)
        if parts == ['A'] and 'acc' in modes and suf == '':
            self.byte(modes['acc']); self.emit_line(base + ' A', com); return
        e = Expr(self, parts[0])
        idx = parts[1] if len(parts) > 1 else ''
        try:
            v = e.value(); known = True
        except Unknown:
            v = 0; known = False
        x = self.fmt(e.ast)
        if suf == 'I':
            self.byte(modes['imm']); self.byte(v)
            self.emit_line('%s #%s' % (base, x), com); return
        if suf == 'DY':
            self.byte(modes['indy']); self.byte(v)
            self.emit_line('%s (%s),Y' % (base, x), com); return
        if suf == 'DX':
            self.byte(modes['indx']); self.byte(v)
            self.emit_line('%s (%s,X)' % (base, x), com); return
        if suf == 'D':
            self.byte(modes['ind']); self.byte(v & 255); self.byte(v >> 8 & 255)
            self.emit_line('%s (%s)' % (base, x), com); return
        if 'rel' in modes:
            self.byte(modes['rel'])
            off = v - (start + 2)
            if self.pass_ == 2 and not -128 <= off <= 127:
                raise AsmError('branchement trop loin vers $%04X à $%04X' % (v, start))
            self.byte(off & 255)
            self.emit_line('%s %s' % (base, x), com); return
        zpm = {'': 'zp', 'X': 'zpx', 'Y': 'zpy'}[idx]
        abm = {'': 'abs', 'X': 'absx', 'Y': 'absy'}[idx]
        if self.pass_ == 1:
            usezp = known and 0 <= v < 256 and zpm in modes
            self.zpdec.append(usezp)
        else:
            usezp = self.zpdec[self.zpidx]; self.zpidx += 1
            if usezp and not 0 <= v < 256: raise AsmError('page zéro invalide')
        sx = (',' + idx) if idx else ''
        if usezp:
            self.byte(modes[zpm]); self.byte(v)
        else:
            if abm not in modes: raise AsmError('mode impossible %s %s' % (base, t))
            self.byte(modes[abm]); self.byte(v & 255); self.byte((v >> 8) & 255)
            if known and 0 <= v < 256 and zpm in modes:
                x = 'a:' + x     # forcer l'adressage absolu
            elif not known and self.pass_ == 2 and 0 <= v < 256 and zpm in modes:
                x = 'a:' + x
        self.emit_line('%s %s%s' % (base, x, sx), com)


def main():
    src = open(sys.argv[1], encoding='latin-1').read()
    overrides = {}
    for a in sys.argv[4:]:
        k, v = a.split('=')
        overrides[canon(k.upper())] = int(v, 0)
    asm = Asm(src, overrides)
    asm.run(1)
    asm.run(2)
    open(sys.argv[2], 'wb').write(bytes(asm.img))
    with open(sys.argv[3], 'w', encoding='utf-8') as f:
        f.write('\n'.join(asm.lines) + '\n')
    syms = sorted((v, k) for k, v in asm.labels.items())
    with open(sys.argv[2] + '.sym', 'w') as f:
        for v, k in syms: f.write('%-8s $%04X\n' % (k, v & 0xFFFF))
    for w in asm.warnings[:20]: print('attention:', w)
    lo = min(i for i in range(65536) if asm.used[i] and i >= 0x200)
    hi = max(i for i in range(65536) if asm.used[i])
    print('code de $%04X à $%04X (%d octets)' % (lo, hi, hi - lo + 1))

if __name__ == '__main__':
    main()
