// Formulas of the Guide as native MathML, shared by both languages.
// The guide text places one with a line holding only $$name$$.

// Round brackets keep text size; otherwise those of f(d) grow as tall as the
// fraction or the cases beside them.
const math = (content: string) => `<math display="block">${content
  .replace(/\n\s*/g, "")
  .replace(/<mo>([()])<\/mo>/g, '<mo stretchy="false">$1</mo>')}</math>`;

const distance = "<msub><mi>d</mi><mi>i</mi></msub>";
const peak = "<msub><mi>d</mi><mi>p</mi></msub>";
const sum = `
  <munderover>
    <mo>∑</mo>
    <mrow><mi>i</mi><mo>=</mo><mn>1</mn></mrow>
    <mi>n</mi>
  </munderover>`;
const score = "<mi>S</mi><mo>(</mo><mi>z</mi><mo>)</mo><mo>=</mo>";
const contribution = "<mi>f</mi><mo>(</mo><mi>d</mi><mo>)</mo><mo>=</mo>";
const gaussianWidth = "<mi>σ</mi><msqrt><mrow><mn>2</mn><mi>π</mi></mrow></msqrt>";
const twoSigmaSquared = "<mrow><mn>2</mn><msup><mi>σ</mi><mn>2</mn></msup></mrow>";

export const guideFormulas: Record<string, string> = {
  // S(z) = K Σ { B^(g-f) / (2B - d_i)^g  if 0 <= d_i <= B;  1 / d_i^f  if d_i > B }
  cgt: math(`
    ${score}<mi>K</mi>${sum}
    <mrow>
      <mo>{</mo>
      <mtable displaystyle="true">
        <mtr>
          <mtd>
            <mfrac>
              <msup><mi>B</mi><mrow><mi>g</mi><mo>−</mo><mi>f</mi></mrow></msup>
              <msup>
                <mrow><mo>(</mo><mn>2</mn><mi>B</mi><mo>−</mo>${distance}<mo>)</mo></mrow>
                <mi>g</mi>
              </msup>
            </mfrac>
            <mo>,</mo>
          </mtd>
          <mtd><mn>0</mn><mo>≤</mo>${distance}<mo>≤</mo><mi>B</mi></mtd>
        </mtr>
        <mtr>
          <mtd><mfrac><mn>1</mn><msubsup><mi>d</mi><mi>i</mi><mi>f</mi></msubsup></mfrac><mo>,</mo></mtd>
          <mtd>${distance}<mo>&gt;</mo><mi>B</mi></mtd>
        </mtr>
      </mtable>
    </mrow>`),

  // S(z) = Σ f(d_i(z))
  jtcSum: math(`
    ${score}${sum}
    <mi>f</mi><mo>(</mo>${distance}<mo>(</mo><mi>z</mi><mo>)</mo><mo>)</mo>`),

  // f(d) = A exp(-b d)
  negativeExponential: math(`
    ${contribution}<mi>A</mi><mspace width="0.17em"></mspace>
    <mi>exp</mi><mrow><mo>(</mo><mo form="prefix">−</mo><mi>b</mi><mi>d</mi><mo>)</mo></mrow>`),

  // f(d) = A / (σ sqrt(2π)) exp[-(d - μ)² / (2σ²)]
  normal: math(`
    ${contribution}
    <mfrac><mi>A</mi><mrow>${gaussianWidth}</mrow></mfrac>
    <mspace width="0.17em"></mspace><mi>exp</mi>
    <mrow>
      <mo>[</mo><mo form="prefix">−</mo>
      <mfrac>
        <msup><mrow><mo>(</mo><mi>d</mi><mo>−</mo><mi>μ</mi><mo>)</mo></mrow><mn>2</mn></msup>
        ${twoSigmaSquared}
      </mfrac>
      <mo>]</mo>
    </mrow>`),

  // f(d) = { P d / d_p  if 0 <= d <= d_p;  P exp[C (d - d_p)]  if d > d_p }
  truncatedNegativeExponential: math(`
    ${contribution}
    <mrow>
      <mo>{</mo>
      <mtable displaystyle="true">
        <mtr>
          <mtd><mi>P</mi><mspace width="0.17em"></mspace><mi>d</mi><mo>/</mo>${peak}<mo>,</mo></mtd>
          <mtd><mn>0</mn><mo>≤</mo><mi>d</mi><mo>≤</mo>${peak}</mtd>
        </mtr>
        <mtr>
          <mtd>
            <mi>P</mi><mspace width="0.17em"></mspace><mi>exp</mi>
            <mrow><mo>[</mo><mi>C</mi><mo>(</mo><mi>d</mi><mo>−</mo>${peak}<mo>)</mo><mo>]</mo></mrow><mo>,</mo>
          </mtd>
          <mtd><mi>d</mi><mo>&gt;</mo>${peak}</mtd>
        </mtr>
      </mtable>
    </mrow>`),

  // f(d) = A / (d² σ sqrt(2π)) exp[-(ln(d²) - μ)² / (2σ²)],  d > 0
  lognormal: math(`
    ${contribution}
    <mfrac><mi>A</mi><mrow><msup><mi>d</mi><mn>2</mn></msup>${gaussianWidth}</mrow></mfrac>
    <mspace width="0.17em"></mspace><mi>exp</mi>
    <mrow>
      <mo>[</mo><mo form="prefix">−</mo>
      <mfrac>
        <msup>
          <mrow>
            <mo>(</mo><mi>ln</mi><mo>(</mo><msup><mi>d</mi><mn>2</mn></msup><mo>)</mo><mo>−</mo><mi>μ</mi><mo>)</mo>
          </mrow>
          <mn>2</mn>
        </msup>
        ${twoSigmaSquared}
      </mfrac>
      <mo>]</mo>
    </mrow>
    <mo>,</mo><mspace width="1em"></mspace><mi>d</mi><mo>&gt;</mo><mn>0</mn>`),

  // f(d) = max(0, I + m d)
  linear: math(`
    ${contribution}<mi>max</mi>
    <mrow><mo>(</mo><mn>0</mn><mo>,</mo><mi>I</mi><mo>+</mo><mi>m</mi><mi>d</mi><mo>)</mo></mrow>`),
};
