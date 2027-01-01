/**
 * Zero-eval, CSP-safe recursive-descent mathematical expression evaluator
 * for Casio fx-50FH / fx-3650P simulator & PRGM interpreter.
 *
 * Supports:
 *  - Numbers & scientific notation (e.g. 1.25e-4, 3E+6)
 *  - Binary ops: +, -, *, /, %, ** (right-associative)
 *  - Unary ops: +, -
 *  - Parentheses: ( ... )
 *  - Whitelisted variables (e.g. A, B, C, D, X, Y, M)
 *  - Whitelisted Math.* & degree-trig functions (__sin, __cos, __tan, __asin, __acos, __atan)
 */

const DEG2RAD = Math.PI / 180;

export const DEFAULT_MATH_FUNCS = Object.freeze({
  __sin: (x) => Math.sin(x * DEG2RAD),
  __cos: (x) => Math.cos(x * DEG2RAD),
  __tan: (x) => Math.tan(x * DEG2RAD),
  __asin: (x) => Math.asin(x) / DEG2RAD,
  __acos: (x) => Math.acos(x) / DEG2RAD,
  __atan: (x) => Math.atan(x) / DEG2RAD,
  'Math.sqrt': Math.sqrt,
  'Math.cbrt': Math.cbrt,
  'Math.abs': Math.abs,
  'Math.log10': Math.log10,
  'Math.log': Math.log,
  'Math.exp': Math.exp,
  'Math.pow': Math.pow,
  'Math.sin': Math.sin,
  'Math.cos': Math.cos,
  'Math.tan': Math.tan,
  'Math.asin': Math.asin,
  'Math.acos': Math.acos,
  'Math.atan': Math.atan,
  'Math.floor': Math.floor,
  'Math.ceil': Math.ceil,
  'Math.round': Math.round,
  'Math.min': Math.min,
  'Math.max': Math.max,
});

const DEFAULT_MATH_CONSTS = Object.freeze({
  'Math.PI': Math.PI,
  'Math.E': Math.E,
});

function tokenize(input) {
  const tokens = [];
  let i = 0;
  const len = input.length;

  while (i < len) {
    const ch = input[i];

    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      i++;
      continue;
    }

    // Number literal (including leading dot and scientific notation)
    if ((ch >= '0' && ch <= '9') || (ch === '.' && i + 1 < len && input[i + 1] >= '0' && input[i + 1] <= '9')) {
      const start = i;
      let hasDot = false;
      while (i < len && ((input[i] >= '0' && input[i] <= '9') || (!hasDot && input[i] === '.'))) {
        if (input[i] === '.') hasDot = true;
        i++;
      }
      if (i < len && (input[i] === 'e' || input[i] === 'E')) {
        let j = i + 1;
        if (j < len && (input[j] === '+' || input[j] === '-')) j++;
        if (j < len && input[j] >= '0' && input[j] <= '9') {
          i = j;
          while (i < len && input[i] >= '0' && input[i] <= '9') i++;
        }
      }
      const num = Number(input.slice(start, i));
      if (!Number.isFinite(num)) throw new Error('Syntax ERROR');
      tokens.push({ type: 'NUM', value: num });
      continue;
    }

    // Two-char operator: **
    if (ch === '*' && input[i + 1] === '*') {
      tokens.push({ type: 'OP', value: '**' });
      i += 2;
      continue;
    }

    // Single-char operators & punctuation
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '%') {
      tokens.push({ type: 'OP', value: ch });
      i++;
      continue;
    }
    if (ch === '(' || ch === ')' || ch === ',') {
      tokens.push({ type: ch, value: ch });
      i++;
      continue;
    }

    // Identifier (variable, __trig, or Math.xxx)
    if ((ch >= 'A' && ch <= 'Z') || (ch >= 'a' && ch <= 'z') || ch === '_') {
      const start = i;
      while (
        i < len &&
        ((input[i] >= 'A' && input[i] <= 'Z') ||
          (input[i] >= 'a' && input[i] <= 'z') ||
          (input[i] >= '0' && input[i] <= '9') ||
          input[i] === '_' ||
          input[i] === '.')
      ) {
        i++;
      }
      tokens.push({ type: 'IDENT', value: input.slice(start, i) });
      continue;
    }

    throw new Error(`Syntax ERROR: unexpected character '${ch}'`);
  }

  tokens.push({ type: 'EOF', value: '' });
  return tokens;
}

export function safeEvalMath(expr, vars = {}, extraFuncs = {}) {
  const src = String(expr ?? '').trim();
  if (!src) throw new Error('Syntax ERROR');
  if (src.length > 2000) throw new Error('Expression too long');

  const tokens = tokenize(src);
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = (expectedType) => {
    const tok = tokens[pos];
    if (expectedType && tok.type !== expectedType) {
      throw new Error(`Syntax ERROR: expected ${expectedType}`);
    }
    pos++;
    return tok;
  };

  function parseExpression() {
    let left = parseTerm();
    while (peek().type === 'OP' && (peek().value === '+' || peek().value === '-')) {
      const op = consume('OP').value;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm() {
    let left = parseUnary();
    while (peek().type === 'OP' && (peek().value === '*' || peek().value === '/' || peek().value === '%')) {
      const op = consume('OP').value;
      const right = parseUnary();
      if (op === '*') left = left * right;
      else if (op === '/') left = left / right;
      else left = left % right;
    }
    return left;
  }

  function parseUnary() {
    if (peek().type === 'OP' && (peek().value === '+' || peek().value === '-')) {
      const op = consume('OP').value;
      const val = parseUnary();
      return op === '-' ? -val : +val;
    }
    return parsePower();
  }

  function parsePower() {
    const base = parsePrimary();
    if (peek().type === 'OP' && peek().value === '**') {
      consume('OP');
      const exp = parseUnary(); // Right-associative & allows 2**-3
      return Math.pow(base, exp);
    }
    return base;
  }

  function parsePrimary() {
    const tok = peek();

    if (tok.type === 'NUM') {
      consume('NUM');
      return tok.value;
    }

    if (tok.type === '(') {
      consume('(');
      const val = parseExpression();
      consume(')');
      return val;
    }

    if (tok.type === 'IDENT') {
      const name = consume('IDENT').value;

      // Function call
      if (peek().type === '(') {
        const fn = Object.prototype.hasOwnProperty.call(extraFuncs, name)
          ? extraFuncs[name]
          : Object.prototype.hasOwnProperty.call(DEFAULT_MATH_FUNCS, name)
            ? DEFAULT_MATH_FUNCS[name]
            : null;
        if (typeof fn !== 'function') {
          throw new Error(`Security ERROR: disallowed function '${name}'`);
        }
        consume('(');
        const args = [];
        if (peek().type !== ')') {
          args.push(parseExpression());
          while (peek().type === ',') {
            consume(',');
            args.push(parseExpression());
          }
        }
        consume(')');
        return fn(...args);
      }

      // Whitelisted constant
      if (Object.prototype.hasOwnProperty.call(DEFAULT_MATH_CONSTS, name)) {
        return DEFAULT_MATH_CONSTS[name];
      }

      // Whitelisted variable
      if (Object.prototype.hasOwnProperty.call(vars, name)) {
        const v = vars[name];
        if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('Math ERROR');
        return v;
      }

      throw new Error(`Security ERROR: unknown identifier '${name}'`);
    }

    throw new Error('Syntax ERROR');
  }

  const result = parseExpression();
  if (peek().type !== 'EOF') throw new Error('Syntax ERROR');
  if (typeof result !== 'number' || !Number.isFinite(result)) throw new Error('Math ERROR');
  return result;
}

if (typeof window !== 'undefined') {
  window.safeEvalMath = safeEvalMath;
}
