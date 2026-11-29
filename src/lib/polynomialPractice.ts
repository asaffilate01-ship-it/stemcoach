/** Exact bounded univariate integer polynomials. No eval or external CAS.
 * Explicit multiplication; x, integer coefficients, +, -, *, parentheses and
 * literal nonnegative powers through 8. Reject unsupported syntax. */
const DEGREE = 8;
const LIMIT = 10n ** 40n;
type Poly = bigint[];
function checked(p: Poly): Poly {
  while (p.length > 1 && p[p.length - 1] === 0n) p.pop();
  if (p.length > DEGREE + 1 || p.some(v => v > LIMIT || v < -LIMIT)) throw new Error("range");
  return p;
}
function add(a: Poly, b: Poly, sign = 1n): Poly {
  return checked(Array.from({length: Math.max(a.length,b.length)}, (_,i) => (a[i] ?? 0n) + sign * (b[i] ?? 0n)));
}
function multiply(a: Poly,b: Poly): Poly {
  const p = Array<bigint>(a.length+b.length-1).fill(0n);
  for (let i=0;i<a.length;i++) for(let j=0;j<b.length;j++) p[i+j] += a[i]*b[j];
  return checked(p);
}
export function parsePolynomial(input: string): Poly | null {
  if (typeof input !== "string" || input.length > 160) return null;
  const s = input.replace(/−/g,"-").replace(/×/g,"*");
  let i=0;
  const spaces=()=>{while(i<s.length && /\s/.test(s[i])) i++;};
  const take=(c:string)=>{spaces(); if(s[i]!==c)return false; i++;return true;};
  const integer=()=>{spaces();const m=/^\d+/.exec(s.slice(i));if(!m || m[0].length>20)throw new Error("integer");i+=m[0].length;return BigInt(m[0]);};
  function atom(): Poly {
    if(take("(")){const p=sum();if(!take(")"))throw new Error("close");return p;}
    if(take("x"))return [0n,1n];
    return [integer()];
  }
  function power(): Poly {
    const a=atom();
    if(!take("^"))return a;
    const n=integer();
    if(n>8n)throw new Error("power");
    let p=[1n];for(let j=0n;j<n;j++)p=multiply(p,a);
    return p;
  }
  function unary(): Poly {
    if(take("+"))return unary();
    if(take("-"))return unary().map(v=>-v);
    return power();
  }
  function product(): Poly {
    let p=unary();
    while(take("*"))p=multiply(p,unary());
    return p;
  }
  function sum(): Poly {
    let p=product();
    for(;;){if(take("+"))p=add(p,product());else if(take("-"))p=add(p,product(),-1n);else return p;}
  }
  try {const p=checked(sum());spaces();return i===s.length?p:null;}catch{return null;}
}
export function polynomialEquivalent(student:string,expected:string):boolean{
  const a=parsePolynomial(student),b=parsePolynomial(expected);
  return a!==null && b!==null && a.length===b.length && a.every((v,i)=>v===b[i]);
}
