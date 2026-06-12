// Configuración de Audio utilizando Web Audio API
const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;

function initAudio() {
  if (!audioCtx) {
    audioCtx = new AudioContext();
  }
}

function playTone(freq, type, duration, vol = 0.15) {
  try {
    initAudio();
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {}
}

function playClick() { playTone(600, 'sine', 0.05, 0.1); }
function playSuccess() { 
  playTone(523.25, 'sine', 0.1, 0.15); 
  setTimeout(() => playTone(659.25, 'sine', 0.1, 0.15), 80); 
  setTimeout(() => playTone(783.99, 'sine', 0.25, 0.2), 160); 
}
function playErrorTone() {
  playTone(220, 'triangle', 0.15, 0.25);
  setTimeout(() => playTone(180, 'triangle', 0.35, 0.25), 100);
}

// Estados de la Calculadora
let displayValue = '0';
let isWaitingForSecondOperand = false;
let firstOperand = null;
let operator = null;

const displayElement = document.getElementById('calc-display');
const historyElement = document.getElementById('calc-history');
const modeBadge = document.getElementById('calc-badge');

function pressKey(key) {
  playClick();
  
  if (Number.isInteger(parseInt(key)) || key === '.') {
    inputDigit(key);
  } else if (key === 'C') {
    clearCalculator();
  } else if (key === 'DEL') {
    deleteLastDigit();
  } else if (key === '%') {
    applyPercentage();
  } else if (['+', '-', '*', '/'].includes(key)) {
    handleOperator(key);
  } else if (key === '=') {
    performCalculation();
  }
  
  updateDisplay();
}

function inputDigit(digit) {
  if (displayValue === '0' && digit !== '.') {
    displayValue = digit;
  } else if (isWaitingForSecondOperand) {
    displayValue = digit;
    isWaitingForSecondOperand = false;
  } else {
    if (digit === '.' && displayValue.includes('.')) return;
    displayValue += digit;
  }
}

function deleteLastDigit() {
  if (displayValue.length > 1) {
    displayValue = displayValue.slice(0, -1);
  } else {
    displayValue = '0';
  }
}

function clearCalculator() {
  displayValue = '0';
  firstOperand = null;
  operator = null;
  isWaitingForSecondOperand = false;
  if (historyElement) historyElement.innerText = '';
  if (modeBadge) modeBadge.classList.add('hidden');
}

function applyPercentage() {
  const val = parseFloat(displayValue);
  displayValue = (val / 100).toString();
}

function handleOperator(nextOperator) {
  const inputValue = parseFloat(displayValue);

  if (operator && isWaitingForSecondOperand) {
    operator = nextOperator;
    updateHistory(nextOperator);
    return;
  }

  if (firstOperand === null && !isNaN(inputValue)) {
    firstOperand = inputValue;
  } else if (operator) {
    const result = calculate(firstOperand, inputValue, operator);
    displayValue = `${parseFloat(result.toFixed(7))}`;
    firstOperand = result;
  }

  isWaitingForSecondOperand = true;
  operator = nextOperator;
  
  if (operator === '*' || operator === '/') {
    if (modeBadge) modeBadge.classList.remove('hidden');
  } else {
    if (modeBadge) modeBadge.classList.add('hidden');
  }

  updateHistory(nextOperator);
}

function updateHistory(opSymbol) {
  const mapSymbols = { '*': '×', '/': '÷', '+': '+', '-': '-' };
  if (historyElement) {
    historyElement.innerText = `${firstOperand} ${mapSymbols[opSymbol] || opSymbol}`;
  }
}

function calculate(first, second, op) {
  if (op === '+') return first + second;
  if (op === '-') return first - second;
  if (op === '*') return first * second;
  if (op === '/') return first / second;
  return second;
}

function updateDisplay() {
  if (displayElement) displayElement.innerText = displayValue;
}

// Teclado físico
document.addEventListener('keydown', (event) => {
  const key = event.key;
  if (key >= '0' && key <= '9') pressKey(key);
  if (key === '.') pressKey('.');
  if (key === '+' || key === '-' || key === '*' || key === '/') pressKey(key);
  if (key === 'Enter' || key === '=') pressKey('=');
  if (key === 'Backspace') pressKey('DEL');
  if (key === 'Escape' || key === 'c' || key === 'C') pressKey('C');
});

// Acción de igualdad
function performCalculation() {
  if (operator === null) return;
  
  const secondOperand = parseFloat(displayValue);
  
  if (operator === '*' && Number.isInteger(firstOperand) && Number.isInteger(secondOperand) && firstOperand > 0 && secondOperand > 0) {
    const result = firstOperand * secondOperand;
    displayValue = result.toString();
    if (historyElement) historyElement.innerText += ` ${secondOperand} =`;
    updateDisplay();
    
    generateCastingOutNines(firstOperand, secondOperand);
    
    const calcSection = document.getElementById('calculator-section');
    const stepSection = document.getElementById('step-by-step-section');
    if (calcSection) calcSection.classList.add('hidden');
    if (stepSection) {
      stepSection.classList.remove('hidden');
      stepSection.classList.add('fade-enter-active');
    }
    
    playSuccess();
    resetCalculatorState();
  } 
  else if (operator === '/' && Number.isInteger(firstOperand) && Number.isInteger(secondOperand) && firstOperand > 0 && secondOperand > 0) {
    const cociente = Math.floor(firstOperand / secondOperand);
    const resto = firstOperand % secondOperand;
    
    displayValue = cociente.toString();
    if (historyElement) historyElement.innerText += ` ${secondOperand} =`;
    updateDisplay();

    generateDivisionProof(firstOperand, secondOperand, cociente, resto);

    const calcSection = document.getElementById('calculator-section');
    const divSection = document.getElementById('division-proof-section');
    if (calcSection) calcSection.classList.add('hidden');
    if (divSection) {
      divSection.classList.remove('hidden');
      divSection.classList.add('fade-enter-active');
    }

    playSuccess();
    
    setTimeout(drawArrows, 150);

    resetCalculatorState();
  } 
  else {
    const result = calculate(firstOperand, secondOperand, operator);
    displayValue = `${parseFloat(result.toFixed(7))}`;
    if (historyElement) historyElement.innerText = '';
    resetCalculatorState();
  }
}

function resetCalculatorState() {
  operator = null;
  firstOperand = null;
  isWaitingForSecondOperand = false;
  if (modeBadge) modeBadge.classList.add('hidden');
}

function backToCalculator() {
  playClick();
  const stepSection = document.getElementById('step-by-step-section');
  const divSection = document.getElementById('division-proof-section');
  const calcSection = document.getElementById('calculator-section');
  
  if (stepSection) stepSection.classList.add('hidden');
  if (divSection) divSection.classList.add('hidden');
  if (calcSection) calcSection.classList.remove('hidden');
  clearCalculator();
}

// Métodos rápidos de carga de ejemplos
function showQuickMultiplication(n1, n2) {
  clearCalculator();
  firstOperand = n1;
  operator = '*';
  displayValue = n2.toString();
  performCalculation();
}

function showQuickDivision(n1, n2) {
  clearCalculator();
  firstOperand = n1;
  operator = '/';
  displayValue = n2.toString();
  performCalculation();
}

// REDUCCIÓN DE DÍGITOS DE LA PRUEBA DEL 9
function reduceDigits(num) {
  let steps = [];
  let currentStr = Math.abs(num).toString();
  
  while (currentStr.length > 1) {
    const digits = currentStr.split('').map(Number);
    const sum = digits.reduce((a, b) => a + b, 0);
    steps.push({
      expression: digits.join(' + '),
      result: sum
    });
    currentStr = sum.toString();
  }
  
  let origFinal = parseInt(currentStr);
  let finalValue = (origFinal === 9) ? 0 : origFinal;
  
  return {
    finalValue: finalValue,
    origFinal: origFinal,
    steps: steps
  };
}

function renderReductionBlock(num, prefix) {
  const reduction = reduceDigits(num);
  const numStr = num.toString();
  
  const exprEl = document.getElementById(`${prefix}-digits-expr`);
  const equals1El = document.getElementById(`${prefix}-equals-1`);
  const step1El = document.getElementById(`${prefix}-digits-step1`);
  const arrow1El = document.getElementById(`${prefix}-arrow-1`);
  const step2El = document.getElementById(`${prefix}-digits-step2`);
  const equals2El = document.getElementById(`${prefix}-equals-2`);
  const finalValEl = document.getElementById(`${prefix}-final-val`);

  if (exprEl) exprEl.innerText = numStr.split('').join(' + ');

  if (numStr.length === 1) {
    if (equals1El) equals1El.classList.add('hidden');
    if (step1El) step1El.classList.add('hidden');
    if (arrow1El) arrow1El.classList.add('hidden');
    if (step2El) step2El.classList.add('hidden');
    if (equals2El) equals2El.classList.add('hidden');
  } else {
    if (equals1El) equals1El.classList.remove('hidden');
    if (step1El) step1El.innerText = reduction.steps[0].result;

    if (reduction.steps.length > 1) {
      if (arrow1El) arrow1El.classList.remove('hidden');
      if (step2El) step2El.classList.remove('hidden');
      if (step2El) step2El.innerText = reduction.steps[1].expression;
      if (equals2El) equals2El.classList.remove('hidden');
    } else {
      if (arrow1El) arrow1El.classList.add('hidden');
      if (step2El) step2El.classList.add('hidden');
      if (equals2El) equals2El.classList.add('hidden');
    }
  }

  if (finalValEl) {
    if (reduction.origFinal === 9) {
      finalValEl.innerHTML = '<span class="line-through text-slate-500 mr-1">9</span> → 0';
    } else {
      finalValEl.innerText = reduction.finalValue;
    }
  }

  return reduction;
}

// MULTIPLICACIÓN: PRUEBA DEL 9 (CON LLEVADAS APILADAS)
function generateCastingOutNines(A, B) {
  const product = A * B;
  
  const reductionA = renderReductionBlock(A, 'mult');
  const reductionB = renderReductionBlock(B, 'multiplier');
  const reductionProduct = renderReductionBlock(product, 'product');

  renderGridMultiplicationMain(A, B, product);

  const valTop = reductionA.finalValue;
  const valBottom = reductionB.finalValue;
  const valLeft = reductionProduct.finalValue;
  
  const valRightMult = valTop * valBottom;
  const reductionRight = reduceDigits(valRightMult);
  const valRight = reductionRight.finalValue;

  const crossTop = document.getElementById('cross-top');
  const crossBottom = document.getElementById('cross-bottom');
  const crossLeft = document.getElementById('cross-left');
  const crossRight = document.getElementById('cross-right');
  
  if (crossTop) crossTop.innerHTML = (reductionA.origFinal === 9) ? '<span class="line-through text-cyan-600 mr-1">9</span>0' : valTop;
  if (crossBottom) crossBottom.innerHTML = (reductionB.origFinal === 9) ? '<span class="line-through text-emerald-600 mr-1">9</span>0' : valBottom;
  if (crossLeft) crossLeft.innerHTML = (reductionProduct.origFinal === 9) ? '<span class="line-through text-indigo-600 mr-1">9</span>0' : valLeft;
  if (crossRight) crossRight.innerHTML = (reductionRight.origFinal === 9) ? '<span class="line-through text-pink-600 mr-1">9</span>0' : valRight;

  const eqRightElement = document.getElementById('cross-right-equation');
  if (eqRightElement) {
    let eqRightHTML = `${valTop} × ${valBottom} = ${valRightMult}`;
    if (valRightMult > 9) {
      const sumParts = valRightMult.toString().split('').join(' + ');
      if (reductionRight.origFinal === 9) {
        eqRightHTML += ` → ${sumParts} = <span class="line-through text-slate-500">9</span> → 0`;
      } else {
        eqRightHTML += ` → ${sumParts} = ${valRight}`;
      }
    } else if (valRightMult === 9) {
      eqRightHTML += ` → <span class="line-through text-slate-500">9</span> → 0`;
    }
    eqRightElement.innerHTML = eqRightHTML;
  }

  const isValid = (valLeft === valRight);
  const symbolElement = document.getElementById('cross-status-symbol');
  const textElement = document.getElementById('cross-status-text');
  const bannerElement = document.getElementById('verdict-banner');
  const iconElement = document.getElementById('verdict-icon');
  const titleElement = document.getElementById('verdict-title');

  if (isValid) {
    if (symbolElement) {
      symbolElement.innerText = '＝';
      symbolElement.className = 'text-2xl font-black text-emerald-500';
    }
    if (textElement) {
      textElement.innerText = 'CORRECTO';
      textElement.className = 'text-[9px] uppercase font-extrabold tracking-widest text-emerald-400';
    }
    if (bannerElement) {
      bannerElement.className = 'w-full p-4 rounded-xl flex items-center justify-center gap-3 border bg-emerald-500/10 border-emerald-500/20 text-emerald-300';
    }
    if (iconElement) {
      iconElement.innerHTML = `<svg class="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>`;
    }
    if (titleElement) {
      titleElement.innerHTML = `¡Resultado Verificado! <span class="text-indigo-400 font-extrabold">${valLeft}</span> = <span class="text-pink-400 font-extrabold">${valRight}</span>`;
    }
  } else {
    if (symbolElement) {
      symbolElement.innerText = '≠';
      symbolElement.className = 'text-2xl font-black text-red-500';
    }
    if (textElement) {
      textElement.innerText = 'ERROR';
      textElement.className = 'text-[9px] uppercase font-extrabold tracking-widest text-red-400';
    }
    if (bannerElement) {
      bannerElement.className = 'w-full p-4 rounded-xl flex items-center justify-center gap-3 border bg-red-500/10 border-red-500/20 text-red-300';
    }
    if (iconElement) {
      iconElement.innerHTML = `<svg class="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>`;
    }
    if (titleElement) {
      titleElement.innerHTML = `Inconsistencia Detectada: <span class="text-indigo-400 font-extrabold">${valLeft}</span> ≠ <span class="text-pink-400 font-extrabold">${valRight}</span>`;
    }
    playErrorTone();
  }
}

// CONSTRUCTOR DEL MOTOR DE MATRIZ DE MULTIPLICACIÓN CON LLEVADAS
function buildMultiplicationGridData(A, B) {
  const A_str = A.toString();
  const B_str = B.toString();
  const prod = A * B;
  const prod_str = prod.toString();
  
  const num_cols = Math.max(A_str.length, B_str.length, prod_str.length) + 2;
  const rows = [];
  
  const carriesRows = [];
  const colors = ['text-cyan-400', 'text-amber-400', 'text-pink-400', 'text-teal-400', 'text-indigo-400'];
  
  for (let j = 0; j < B_str.length; j++) {
    const d = parseInt(B_str[B_str.length - 1 - j]);
    if (d === 0 && B_str.length > 1) continue;
    
    const carries = Array(num_cols).fill('');
    let carry = 0;
    
    for (let i = 0; i < A_str.length; i++) {
      const digitA = parseInt(A_str[A_str.length - 1 - i]);
      const mult = digitA * d + carry;
      carry = Math.floor(mult / 10);
      
      const colIdx = num_cols - 1 - i;
      if (carry > 0) {
        carries[colIdx - 1] = carry;
      }
    }
    
    carriesRows.push({
      carries: carries,
      color: colors[j % colors.length]
    });
  }
  
  carriesRows.reverse().forEach(rowObj => {
    if (rowObj.carries.some(c => c !== '')) {
      rows.push({
        type: 'carry',
        cells: rowObj.carries.map(c => c !== '' ? `<span class="${rowObj.color} text-[10px] md:text-xs font-bold bg-slate-900/80 px-1.5 py-0.5 rounded-md border border-slate-700/30">${c}</span>` : ''),
        borderBottom: false
      });
    }
  });
  
  const multiplicandCells = Array(num_cols).fill('');
  for (let i = 0; i < A_str.length; i++) {
    const colIdx = num_cols - 1 - i;
    const char = A_str[A_str.length - 1 - i];
    multiplicandCells[colIdx] = `<span class="text-cyan-400 font-bold">${char}</span>`;
  }
  rows.push({
    type: 'multiplicand',
    cells: multiplicandCells,
    borderBottom: false
  });
  
  const multiplierCells = Array(num_cols).fill('');
  const opCol = num_cols - 1 - Math.max(A_str.length, B_str.length) - 1;
  multiplierCells[opCol] = `<span class="text-red-500 font-extrabold">×</span>`;
  for (let i = 0; i < B_str.length; i++) {
    const colIdx = num_cols - 1 - i;
    const char = B_str[B_str.length - 1 - i];
    multiplierCells[colIdx] = `<span class="text-emerald-400 font-bold">${char}</span>`;
  }
  rows.push({
    type: 'multiplier',
    cells: multiplierCells,
    borderBottom: true
  });
  
  if (B_str.length > 1) {
    for (let j = 0; j < B_str.length; j++) {
      const d = parseInt(B_str[B_str.length - 1 - j]);
      if (d === 0) continue;
      
      const partialVal = A * d;
      const partialValStr = partialVal.toString();
      const partialCells = Array(num_cols).fill('');
      
      for (let i = 0; i < partialValStr.length; i++) {
        const colIdx = num_cols - 1 - j - i;
        const char = partialValStr[partialValStr.length - 1 - i];
        partialCells[colIdx] = `<span class="text-slate-300 font-medium">${char}</span>`;
      }
      rows.push({
        type: 'partial',
        cells: partialCells,
        borderBottom: false
      });
    }
    rows[rows.length - 1].borderBottom = true;
  }
  
  const productCells = Array(num_cols).fill('');
  for (let i = 0; i < prod_str.length; i++) {
    const colIdx = num_cols - 1 - i;
    const char = prod_str[prod_str.length - 1 - i];
    productCells[colIdx] = `<span class="text-white font-black">${char}</span>`;
  }
  rows.push({
    type: 'product',
    cells: productCells,
    borderBottom: false
  });
  
  return {
    rows: rows,
    num_cols: num_cols
  };
}

function renderGridMultiplicationMain(A, B, product) {
  const gridData = buildMultiplicationGridData(A, B);
  const gridContainer = document.getElementById('multiplication-grid');
  if (!gridContainer) return;
  
  let html = `<div class="grid gap-1 justify-center mx-auto" style="grid-template-columns: repeat(${gridData.num_cols}, minmax(0, 1fr)); max-width: ${gridData.num_cols * 44}px;">`;
  
  gridData.rows.forEach(row => {
    row.cells.forEach(cellContent => {
      let borderClass = "border border-slate-800/40 bg-slate-900/20";
      if (row.type === 'carry') {
        borderClass = "";
      }
      let bottomBorder = row.borderBottom ? "border-b-[3px] border-b-slate-500" : "";
      
      html += `
        <div class="w-8 h-8 md:w-11 md:h-11 flex items-center justify-center font-bold text-base md:text-xl relative ${borderClass} ${bottomBorder} rounded-sm">
          ${cellContent}
        </div>
      `;
    });
  });
  
  html += `</div>`;
  gridContainer.innerHTML = html;
}

// ALGORITMO COMPLETO DE DIVISIÓN TRADICIONAL CON RESTAS ESCRITAS EN CUADRÍCULA
function buildTraditionalDivisionSteps(dividendo, divisor) {
  const divStr = dividendo.toString();
  const rows = [];
  
  let currentIdx = 0;
  let partialDividendoStr = "";
  
  let divDigits = divStr.split('');
  let firstRow = Array(12).fill('');
  
  for (let i = 0; i < divDigits.length; i++) {
    firstRow[i] = `<span class="text-red-500 font-extrabold" id="cell-dividend-${i}">${divDigits[i]}</span>`;
  }
  
  firstRow[7] = `<span class="text-slate-400 border-l-[4px] border-slate-400 pl-2 h-full inline-block"></span>`;
  
  let divisorDigits = divisor.toString().split('');
  for (let i = 0; i < divisorDigits.length; i++) {
    const idStr = (i === 0) ? 'id="div-divisor"' : '';
    firstRow[8 + i] = `<span class="text-blue-400 font-bold" ${idStr}>${divisorDigits[i]}</span>`;
  }
  
  rows.push({
    cells: firstRow,
    borderBottom: false,
    divisorUnderline: true
  });

  let firstLoop = true;
  let cocienteStr = "";

  while (currentIdx < divStr.length) {
    let nextDigit = divStr[currentIdx];
    partialDividendoStr += nextDigit;
    currentIdx++;

    let currentVal = parseInt(partialDividendoStr);

    if (currentVal < divisor && currentIdx < divStr.length) {
      if (cocienteStr.length > 0) {
        cocienteStr += "0";
      }
      continue;
    }

    let digitCociente = Math.floor(currentVal / divisor);
    cocienteStr += digitCociente.toString();

    let productToSubtract = divisor * digitCociente;
    let finalRemainder = currentVal - productToSubtract;

    let subtractionRow = Array(12).fill('');
    let subDigits = productToSubtract.toString().split('');
    
    let subStartPos = currentIdx - subDigits.length;
    
    if (subStartPos > 0) {
      subtractionRow[subStartPos - 1] = `<span class="text-red-500/50">-</span>`;
    } else {
      subtractionRow[0] = `<span class="text-red-500/50" style="margin-left: -12px;">-</span>`;
    }

    for (let i = 0; i < subDigits.length; i++) {
      subtractionRow[subStartPos + i] = `<span class="text-slate-400 font-medium">${subDigits[i]}</span>`;
    }

    if (firstLoop) {
      let cocienteDigits = cocienteStr.split('');
      for (let i = 0; i < cocienteDigits.length; i++) {
        subtractionRow[8 + i] = `<span class="text-orange-400 font-bold" id="div-cociente-temp">${cocienteDigits[i]}</span>`;
      }
      firstLoop = false;
    }

    rows.push({
      cells: subtractionRow,
      borderBottom: true,
      borderRange: [Math.max(0, subStartPos - 1), currentIdx - 1]
    });

    let remainderRow = Array(12).fill('');
    let remDigits = finalRemainder.toString().padStart(currentIdx - subStartPos, '0').split('');
    
    let remStartPos = currentIdx - remDigits.length;
    for (let i = 0; i < remDigits.length; i++) {
      const isFinalResidue = (currentIdx === divStr.length && i === remDigits.length - 1);
      const finalId = isFinalResidue ? 'id="div-resto"' : '';
      const finalClass = isFinalResidue ? 'text-emerald-400 font-extrabold relative' : 'text-slate-300 font-bold';
      
      let content = `<span class="${finalClass}" ${finalId}>${remDigits[i]}</span>`;
      
      if (isFinalResidue) {
        content += `<span class="absolute -bottom-4 right-1 w-10 h-3 border-b-[3px] border-r-[3px] border-l-[3px] border-emerald-400 rounded-b-full inline-block" id="div-resto-container"></span>`;
      }
      
      remainderRow[remStartPos + i] = content;
    }

    rows.push({
      cells: remainderRow,
      borderBottom: false
    });

    partialDividendoStr = finalRemainder.toString();
  }

  let finalCocienteDigits = cocienteStr.split('');
  
  if (rows.length > 1) {
    let fullCocienteHTML = "";
    for (let i = 0; i < finalCocienteDigits.length; i++) {
      const idStr = (i === 0) ? 'id="div-cociente"' : '';
      fullCocienteHTML += `<span class="text-orange-400 font-bold text-3xl" ${idStr}>${finalCocienteDigits[i]}</span>`;
    }
    rows[1].cells[8] = `<div class="flex gap-1">${fullCocienteHTML}</div>`;
    for (let i = 9; i < 12; i++) {
      rows[1].cells[i] = '';
    }
  }

  return rows;
}

// MOTOR DE RENDERIZADO CUADRICULADO DE LA PRUEBA DE LA DIVISIÓN
function generateDivisionProofGridHTML(dividendo, divisor, cociente, resto) {
  let topNum, bottomNum, topColor, bottomColor, topId, bottomId, topLabel, bottomLabel;
  
  if (cociente >= divisor) {
    topNum = cociente;
    bottomNum = divisor;
    topColor = "text-orange-400";
    bottomColor = "text-blue-400";
    topId = "p-cociente";
    bottomId = "p-divisor";
    topLabel = "cociente";
    bottomLabel = "divisor";
  } else {
    topNum = divisor;
    bottomNum = cociente;
    topColor = "text-blue-400";
    bottomColor = "text-orange-400";
    topId = "p-divisor";
    bottomId = "p-cociente";
    topLabel = "divisor";
    bottomLabel = "cociente";
  }
  
  const top_str = topNum.toString();
  const bottom_str = bottomNum.toString();
  const mult_res = topNum * bottomNum;
  const mult_res_str = mult_res.toString();
  const resto_str = resto.toString();
  const div_str = dividendo.toString();
  
  const num_cols = Math.max(top_str.length, bottom_str.length, mult_res_str.length, resto_str.length, div_str.length) + 2;
  const rows = [];
  
  const carriesRows = [];
  const colors = ['text-cyan-400', 'text-amber-400', 'text-pink-400', 'text-teal-400', 'text-indigo-400'];
  
  for (let j = 0; j < bottom_str.length; j++) {
    const d = parseInt(bottom_str[bottom_str.length - 1 - j]);
    if (d === 0 && bottom_str.length > 1) continue;
    
    const carries = Array(num_cols).fill('');
    let carry = 0;
    
    for (let i = 0; i < top_str.length; i++) {
      const digitA = parseInt(top_str[top_str.length - 1 - i]);
      const mult = digitA * d + carry;
      carry = Math.floor(mult / 10);
      
      const colIdx = num_cols - 1 - i;
      if (carry > 0) {
        carries[colIdx - 1] = carry;
      }
    }
    carriesRows.push({
      carries: carries,
      color: colors[j % colors.length]
    });
  }
  
  carriesRows.reverse().forEach(rowObj => {
    if (rowObj.carries.some(c => c !== '')) {
      rows.push({
        type: 'carry',
        cells: rowObj.carries.map(c => c !== '' ? `<span class="${rowObj.color} text-[10px] md:text-xs font-bold bg-slate-900/80 px-1 rounded">${c}</span>` : ''),
        borderBottom: false
      });
    }
  });
  
  const topCells = Array(num_cols).fill('');
  for (let i = 0; i < top_str.length; i++) {
    const colIdx = num_cols - 1 - i;
    const char = top_str[top_str.length - 1 - i];
    const idAttr = (i === Math.floor(top_str.length / 2)) ? `id="${topId}"` : '';
    topCells[colIdx] = `<span ${idAttr} class="${topColor} font-bold">${char}</span>`;
  }
  rows.push({
    type: 'topNum',
    cells: topCells,
    borderBottom: false,
    label: topLabel,
    labelColor: topColor
  });
  
  const bottomCells = Array(num_cols).fill('');
  const opCol = num_cols - 1 - Math.max(top_str.length, bottom_str.length) - 1;
  bottomCells[opCol] = `<span class="text-slate-500 font-extrabold">×</span>`;
  for (let i = 0; i < bottom_str.length; i++) {
    const colIdx = num_cols - 1 - i;
    const char = bottom_str[bottom_str.length - 1 - i];
    const idAttr = (i === Math.floor(bottom_str.length / 2)) ? `id="${bottomId}"` : '';
    bottomCells[colIdx] = `<span ${idAttr} class="${bottomColor} font-bold">${char}</span>`;
  }
  rows.push({
    type: 'bottomNum',
    cells: bottomCells,
    borderBottom: true,
    label: bottomLabel,
    labelColor: bottomColor
  });
  
  if (bottom_str.length > 1) {
    for (let j = 0; j < bottom_str.length; j++) {
      const d = parseInt(bottom_str[bottom_str.length - 1 - j]);
      if (d === 0) continue;
      const pVal = topNum * d;
      const pValStr = pVal.toString();
      const pCells = Array(num_cols).fill('');
      for (let i = 0; i < pValStr.length; i++) {
        const colIdx = num_cols - 1 - j - i;
        const char = pValStr[pValStr.length - 1 - i];
        pCells[colIdx] = `<span class="text-slate-400 font-medium">${char}</span>`;
      }
      rows.push({
        type: 'partial',
        cells: pCells,
        borderBottom: false
      });
    }
    rows[rows.length - 1].borderBottom = true;
  }
  
  const multResCells = Array(num_cols).fill('');
  const isExact = (resto === 0);
  const resColor = isExact ? "text-red-500 font-black text-2xl md:text-3xl" : "text-slate-300 font-bold";
  const resId = isExact ? `id="p-dividendo"` : '';
  
  for (let i = 0; i < mult_res_str.length; i++) {
    const colIdx = num_cols - 1 - i;
    const char = mult_res_str[mult_res_str.length - 1 - i];
    multResCells[colIdx] = `<span ${resId} class="${resColor}">${char}</span>`;
  }
  rows.push({
    type: 'multResult',
    cells: multResCells,
    borderBottom: false,
    label: isExact ? 'dividendo' : '',
    labelColor: isExact ? 'text-red-500' : ''
  });
  
  if (resto > 0) {
    const restoCells = Array(num_cols).fill('');
    restoCells[opCol] = `<span class="text-slate-500 font-extrabold">+</span>`;
    for (let i = 0; i < resto_str.length; i++) {
      const colIdx = num_cols - 1 - i;
      const char = resto_str[resto_str.length - 1 - i];
      const idAttr = (i === Math.floor(resto_str.length / 2)) ? `id="p-resto"` : '';
      restoCells[colIdx] = `<span ${idAttr} class="text-emerald-400 font-bold">${char}</span>`;
    }
    rows.push({
      type: 'resto',
      cells: restoCells,
      borderBottom: true,
      label: 'resto',
      labelColor: 'text-emerald-400'
    });
    
    const divCells = Array(num_cols).fill('');
    for (let i = 0; i < div_str.length; i++) {
      const colIdx = num_cols - 1 - i;
      const char = div_str[div_str.length - 1 - i];
      const idAttr = (i === Math.floor(div_str.length / 2)) ? `id="p-dividendo"` : '';
      divCells[colIdx] = `<span ${idAttr} class="text-red-500 font-black text-2xl md:text-3xl">${char}</span>`;
    }
    rows.push({
      type: 'dividendo',
      cells: divCells,
      borderBottom: false,
      label: 'dividendo',
      labelColor: 'text-red-500'
    });
  }
  
  let html = `<div class="grid gap-x-1 gap-y-1.5 justify-center mx-auto" style="grid-template-columns: repeat(${num_cols + 2}, minmax(0, 1fr)); max-width: ${(num_cols + 2) * 44}px;">`;
  
  rows.forEach(row => {
    row.cells.forEach(cellContent => {
      let borderClass = "border border-slate-800/40 bg-slate-900/20";
      if (row.type === 'carry') {
        borderClass = "";
      }
      let bottomBorder = row.borderBottom ? "border-b-[3px] border-b-slate-500" : "";
      html += `
        <div class="w-8 h-8 md:w-11 md:h-11 flex items-center justify-center font-bold text-base md:text-xl relative ${borderClass} ${bottomBorder} rounded-sm">
          ${cellContent}
        </div>
      `;
    });
    
    const lbl = row.label ? `<span class="text-[10px] md:text-xs font-semibold uppercase tracking-wider">${row.label}</span>` : '';
    const lblCol = row.labelColor || '';
    html += `
      <div class="col-span-2 flex items-center pl-2 ${lblCol} select-none">
        ${lbl}
      </div>
    `;
  });
  
  html += `</div>`;
  return html;
}

function generateDivisionProof(dividendo, divisor, cociente, resto) {
  const tableGrid = document.getElementById('division-table-grid');
  if (!tableGrid) return;
  
  tableGrid.innerHTML = '';
  
  const divisionRows = buildTraditionalDivisionSteps(dividendo, divisor);
  
  divisionRows.forEach((row, rIdx) => {
    for (let cIdx = 0; cIdx < 12; cIdx++) {
      const cellEl = document.createElement('div');
      cellEl.className = "col-span-1 flex items-center justify-center min-h-[48px] py-1 text-center relative";
      cellEl.innerHTML = row.cells[cIdx] || '';
      
      if (row.borderBottom && rIdx > 0) {
        const range = row.borderRange;
        if (range && cIdx >= range[0] && cIdx <= range[1]) {
          cellEl.className += " border-b-2 border-slate-500";
        }
      }
      
      if (row.divisorUnderline && cIdx >= 7) {
        cellEl.className += " border-b-[4px] border-slate-400";
      }
      
      tableGrid.appendChild(cellEl);
    }
  });
  
  const proofContainer = document.getElementById('division-proof-grid-container');
  if (proofContainer) {
    proofContainer.innerHTML = generateDivisionProofGridHTML(dividendo, divisor, cociente, resto);
  }
}

// TRAZADO DINÁMICO DE FLECHAS SVG
function drawArrows() {
  const svg = document.getElementById('arrow-svg');
  const container = document.getElementById('division-container');
  
  if (!svg || !container || window.innerWidth < 1024 || container.offsetParent === null) {
    if (svg) svg.innerHTML = '';
    return;
  }
  
  const rectContainer = container.getBoundingClientRect();
  
  function getCoords(id, side = 'center') {
    const el = document.getElementById(id);
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const x = rect.left - rectContainer.left;
    const y = rect.top - rectContainer.top;
    
    if (side === 'left') return { x: x, y: y + rect.height / 2 };
    if (side === 'right') return { x: x + rect.width, y: y + rect.height / 2 };
    if (side === 'top') return { x: x + rect.width / 2, y: y };
    if (side === 'bottom') return { x: x + rect.width / 2, y: y + rect.height };
    return { x: x + rect.width / 2, y: y + rect.height / 2 };
  }
  
  const divDivisor = getCoords('div-divisor', 'right');
  const pDivisor = getCoords('p-divisor', 'left');
  const divCociente = getCoords('div-cociente', 'right');
  const pCociente = getCoords('p-cociente', 'left');
  const divResto = getCoords('div-resto-container', 'bottom');
  const pResto = getCoords('p-resto', 'left');
  const divDividendo = getCoords('cell-dividend-0', 'left');
  const pDividendo = getCoords('p-dividendo', 'bottom');
  
  let pathsHTML = `
    <defs>
      <marker id="arrow-blue" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#38bdf8" />
      </marker>
      <marker id="arrow-orange" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#fb923c" />
      </marker>
      <marker id="arrow-green" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#34d399" />
      </marker>
      <marker id="arrow-red" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#ef4444" />
      </marker>
    </defs>
  `;
  
  if (divDivisor && pDivisor) {
    const bluePath = `M ${divDivisor.x} ${divDivisor.y} C ${divDivisor.x + 40} ${divDivisor.y}, ${pDivisor.x - 40} ${pDivisor.y}, ${pDivisor.x - 5} ${pDivisor.y}`;
    pathsHTML += `<path d="${bluePath}" stroke="#38bdf8" stroke-width="3" fill="none" marker-end="url(#arrow-blue)" />`;
  }
  
  if (divCociente && pCociente) {
    const orangePath = `M ${divCociente.x} ${divCociente.y} C ${divCociente.x + 40} ${divCociente.y}, ${pCociente.x - 40} ${pCociente.y}, ${pCociente.x - 5} ${pCociente.y}`;
    pathsHTML += `<path d="${orangePath}" stroke="#fb923c" stroke-width="3" fill="none" marker-end="url(#arrow-orange)" />`;
  }
  
  if (divResto && pResto) {
    const greenElbowY = divResto.y + 35; 
    const greenPath = `M ${divResto.x} ${divResto.y} 
                       L ${divResto.x} ${greenElbowY} 
                       L ${pResto.x - 25} ${greenElbowY} 
                       C ${pResto.x - 10} ${greenElbowY}, ${pResto.x - 10} ${pResto.y}, ${pResto.x - 5} ${pResto.y}`;
    pathsHTML += `<path d="${greenPath}" stroke="#34d399" stroke-width="3" fill="none" marker-end="url(#arrow-green)" />`;
  }
  
  if (pDividendo && divDividendo) {
    const redBottomY = rectContainer.height - 15; 
    const redFarLeftX = 15; 
    const redPath = `M ${pDividendo.x} ${pDividendo.y} 
                     L ${pDividendo.x} ${redBottomY} 
                     L ${redFarLeftX} ${redBottomY} 
                     L ${redFarLeftX} ${divDividendo.y} 
                     L ${divDividendo.x - 5} ${divDividendo.y}`;
    pathsHTML += `<path d="${redPath}" stroke="#ef4444" stroke-width="3" fill="none" marker-end="url(#arrow-red)" />`;
  }
  
  svg.innerHTML = pathsHTML;
}

window.addEventListener('resize', drawArrows);

window.onload = function() {
  clearCalculator();
}
