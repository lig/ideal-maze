const PAD = 20;
const MIN_CELL = 12;
const MAX_CELL = 56;
const FITTED_SIDE = 40;
const FITTED_SPAN = 520;
const BORDER_COLOR = "#1b2330";
const BORDER_WIDTH = 2;

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const next = x % y;
    x = y;
    y = next;
  }
  return x;
}

function nextCoprime(width, height) {
  let candidate = height + 1;
  while (gcd(width, candidate) !== 1) candidate += 1;
  return candidate;
}

function nextCoprimeToward(value, other, direction) {
  const step = direction < 0 ? -1 : 1;
  let candidate = value;
  while (gcd(candidate, other) !== 1) {
    candidate += step;
    if (candidate < 1) return 1;
  }
  return candidate;
}

function parsePositiveInt(value) {
  const text = String(value).trim();
  if (!/^[1-9]\d*$/.test(text)) return null;
  const number = Number(text);
  if (!Number.isSafeInteger(number)) return null;
  return number;
}

// The corner is 90 degrees, so the inward bisector is the diagonal (dx, dy) = (1, 1).
// Axis-aligned walls reflect by flipping one sign: vertical walls negate dx,
// horizontal walls negate dy. |dx| and |dy| stay 1, so the ray only turns on
// integer lattice points. Each run walks the unit squares whose interiors the
// diagonal enters, then stops when the next hit is a corner (both walls at once).
function traceBilliard(width, height) {
  const cells = [];
  // Later arrivals at a lattice point already on the path are self-intersections.
  const seen = new Set(["0,0"]);
  let x = 0;
  let y = 0;
  let dx = 1;
  let dy = 1;

  while (cells.length < width * height) {
    const stepsX = dx > 0 ? width - x : x;
    const stepsY = dy > 0 ? height - y : y;
    const steps = Math.min(stepsX, stepsY);
    if (steps === 0) break;

    for (let k = 0; k < steps; k += 1) {
      const cellX = dx > 0 ? x + k : x - 1 - k;
      const cellY = dy > 0 ? y + k : y - 1 - k;
      const enterX = dx > 0 ? x + k : x - k;
      const enterY = dy > 0 ? y + k : y - k;
      const exitX = enterX + dx;
      const exitY = enterY + dy;
      const exitKey = `${exitX},${exitY}`;
      const crosses = seen.has(exitKey);
      seen.add(exitKey);
      cells.push({
        x: cellX,
        y: cellY,
        from: [enterX, enterY],
        to: [exitX, exitY],
        crosses,
      });
    }

    x += dx * steps;
    y += dy * steps;

    if (stepsX === stepsY) {
      return { cells, corner: [x, y] };
    }
    if (steps === stepsX) dx = -dx;
    else dy = -dy;
  }

  return { cells, corner: [x, y] };
}

// The ray arrives at the far corner of a cell. The two edges that meet there
// form an arrow around the cell the ray is leaving.
function wallsForSegment(segment) {
  const [x0, y0] = segment.from;
  const [x1, y1] = segment.to;
  return [
    [x0, y1],
    [x1, y1],
    [x1, y0],
  ];
}

function cellSizeFor(width, height) {
  const longest = Math.max(width, height);
  if (longest > FITTED_SIDE) return MIN_CELL;
  const fitted = Math.floor(FITTED_SPAN / longest);
  return Math.max(MIN_CELL, Math.min(MAX_CELL, fitted));
}

if (typeof document !== "undefined") {
  boot();
}

function boot() {
  const widthInput = document.querySelector("#width");
  const heightInput = document.querySelector("#height");
  const messageEl = document.querySelector("#message");
  const canvas = document.querySelector("#board");
  const ctx = canvas.getContext("2d");
  const instantSwitch = document.querySelector("#instant");
  const playButton = document.querySelector("#play");
  const pauseButton = document.querySelector("#pause");
  const stepButton = document.querySelector("#step");
  const resetButton = document.querySelector("#reset");
  const coprimeButton = document.querySelector("#make-coprime");
  const gridSwitch = document.querySelector("#show-grid");
  const raySwitch = document.querySelector("#show-ray");
  const wallSwitch = document.querySelector("#show-walls");

  let layout = null;
  let cells = [];
  let corner = null;
  let shown = 0;
  let timer = null;

  function setMessage(text, isError) {
    messageEl.textContent = text;
    messageEl.classList.toggle("error", Boolean(isError));
  }

  function stopPlayback() {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  }

  function clearCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const cssWidth = 640;
    const cssHeight = 360;
    canvas.style.width = `${cssWidth}px`;
    canvas.style.height = `${cssHeight}px`;
    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssWidth, cssHeight);
    ctx.fillStyle = "#f7f8fa";
    ctx.fillRect(0, 0, cssWidth, cssHeight);
  }

  function draw() {
    if (!layout) {
      clearCanvas();
      return;
    }

    const { width, height, cell } = layout;
    const cssWidth = PAD * 2 + width * cell;
    const cssHeight = PAD * 2 + height * cell;
    const dpr = window.devicePixelRatio || 1;
    canvas.style.width = `${cssWidth}px`;
    canvas.style.height = `${cssHeight}px`;
    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = "#f7f8fa";
    ctx.fillRect(0, 0, cssWidth, cssHeight);

    if (gridSwitch.checked) {
      ctx.beginPath();
      ctx.strokeStyle = "#d5dbe3";
      ctx.lineWidth = 1;
      for (let column = 0; column <= width; column += 1) {
        const x = PAD + column * cell + 0.5;
        ctx.moveTo(x, PAD);
        ctx.lineTo(x, PAD + height * cell);
      }
      for (let row = 0; row <= height; row += 1) {
        const y = PAD + row * cell + 0.5;
        ctx.moveTo(PAD, y);
        ctx.lineTo(PAD + width * cell, y);
      }
      ctx.stroke();
    }

    if (wallSwitch.checked && shown > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(PAD, PAD, width * cell, height * cell);
      ctx.clip();
      ctx.strokeStyle = BORDER_COLOR;
      ctx.lineWidth = BORDER_WIDTH;
      ctx.lineJoin = "miter";
      ctx.beginPath();
      for (let index = 0; index < shown; index += 1) {
        if (!cells[index].crosses) continue;
        const [left, cornerPoint, right] = wallsForSegment(cells[index]);
        const [x0, y0] = latticePoint(left, height, cell);
        const [x1, y1] = latticePoint(cornerPoint, height, cell);
        const [x2, y2] = latticePoint(right, height, cell);
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x2, y2);
      }
      ctx.stroke();
      ctx.restore();
    }

    ctx.strokeStyle = BORDER_COLOR;
    ctx.lineWidth = BORDER_WIDTH;
    ctx.strokeRect(PAD + 1, PAD + 1, width * cell - 2, height * cell - 2);

    if (raySwitch.checked && shown > 0) {
      ctx.beginPath();
      ctx.strokeStyle = "#215f9a";
      ctx.lineWidth = 2.5;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      const [startX, startY] = latticePoint(cells[0].from, height, cell);
      ctx.moveTo(startX, startY);
      for (let index = 0; index < shown; index += 1) {
        const [endX, endY] = latticePoint(cells[index].to, height, cell);
        ctx.lineTo(endX, endY);
      }
      ctx.stroke();

      const [tipX, tipY] = latticePoint(cells[shown - 1].to, height, cell);
      drawCornerDot(tipX, tipY, "#215f9a");
    }

    drawCornerDot(PAD, PAD + height * cell, BORDER_COLOR);
  }

  function latticePoint([x, y], height, cell) {
    return [PAD + x * cell, PAD + (height - y) * cell];
  }

  function drawCornerDot(x, y, color) {
    ctx.beginPath();
    ctx.fillStyle = color;
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function applyInputs() {
    stopPlayback();
    const width = parsePositiveInt(widthInput.value);
    const height = parsePositiveInt(heightInput.value);
    const notCoprime = width !== null && height !== null && gcd(width, height) !== 1;
    coprimeButton.hidden = !notCoprime;

    if (width === null || height === null) {
      layout = null;
      cells = [];
      corner = null;
      shown = 0;
      setMessage("Enter two positive integers.", true);
      draw();
      return false;
    }

    if (notCoprime) {
      layout = null;
      cells = [];
      corner = null;
      shown = 0;
      setMessage(`${width} and ${height} are not coprime, so the path is not drawn.`, true);
      draw();
      return false;
    }

    const traced = traceBilliard(width, height);
    layout = { width, height, cell: cellSizeFor(width, height) };
    cells = traced.cells;
    corner = traced.corner;
    shown = instantSwitch.checked ? cells.length : 0;
    setMessage(
      `${width} and ${height} are coprime. The path visits ${cells.length} cells and stops at (${corner[0]}, ${corner[1]}).`,
      false,
    );
    draw();
    return true;
  }

  function syncPlaybackControls() {
    const locked = instantSwitch.checked;
    playButton.disabled = locked;
    pauseButton.disabled = locked;
    stepButton.disabled = locked;
    resetButton.disabled = locked;
    if (locked) stopPlayback();
  }

  function step() {
    if (instantSwitch.checked) return;
    if (!layout && !applyInputs()) return;
    if (shown >= cells.length) {
      stopPlayback();
      return;
    }
    shown += 1;
    draw();
    if (shown >= cells.length) {
      stopPlayback();
      setMessage(
        `Done. The ray reached corner (${corner[0]}, ${corner[1]}) after ${cells.length} cells.`,
        false,
      );
    }
  }

  function play() {
    if (instantSwitch.checked) return;
    if (!layout && !applyInputs()) return;
    if (shown >= cells.length) {
      shown = 0;
      setMessage(
        `${layout.width} and ${layout.height} are coprime. The path visits ${cells.length} cells and stops at (${corner[0]}, ${corner[1]}).`,
        false,
      );
      draw();
    }
    if (timer !== null) return;
    timer = setInterval(step, 160);
  }

  function reset() {
    if (instantSwitch.checked) return;
    stopPlayback();
    if (!layout) {
      applyInputs();
      return;
    }
    shown = 0;
    setMessage(
      `${layout.width} and ${layout.height} are coprime. The path visits ${cells.length} cells and stops at (${corner[0]}, ${corner[1]}).`,
      false,
    );
    draw();
  }

  bindSideInput(widthInput, heightInput);
  bindSideInput(heightInput, widthInput);

  function bindSideInput(input, otherInput) {
    let direction = 0;

    function release() {
      direction = 0;
    }

    input.addEventListener("pointerdown", (event) => {
      const rect = input.getBoundingClientRect();
      const onSpinner = event.clientX >= rect.right - 22;
      direction = onSpinner ? (event.clientY < rect.top + rect.height / 2 ? 1 : -1) : 0;
      if (!onSpinner) return;
      window.addEventListener("pointerup", release, { once: true });
      window.addEventListener("pointercancel", release, { once: true });
    });

    input.addEventListener("keydown", (event) => {
      if (event.key === "ArrowUp") direction = 1;
      else if (event.key === "ArrowDown") direction = -1;
      else direction = 0;
    });
    input.addEventListener("keyup", release);

    input.addEventListener("input", () => {
      if (instantSwitch.checked && direction !== 0) {
        const value = parsePositiveInt(input.value);
        const other = parsePositiveInt(otherInput.value);
        if (value !== null && other !== null && gcd(value, other) !== 1) {
          input.value = String(nextCoprimeToward(value, other, direction));
        }
      }
      applyInputs();
    });
  }
  gridSwitch.addEventListener("change", draw);
  raySwitch.addEventListener("change", draw);
  wallSwitch.addEventListener("change", draw);
  instantSwitch.addEventListener("change", () => {
    syncPlaybackControls();
    if (!instantSwitch.checked) return;
    if (!layout && !applyInputs()) return;
    shown = cells.length;
    draw();
  });
  playButton.addEventListener("click", play);
  pauseButton.addEventListener("click", stopPlayback);
  stepButton.addEventListener("click", step);
  resetButton.addEventListener("click", reset);
  coprimeButton.addEventListener("click", () => {
    const width = parsePositiveInt(widthInput.value);
    const height = parsePositiveInt(heightInput.value);
    if (width === null || height === null) return;
    heightInput.value = String(nextCoprime(width, height));
    applyInputs();
  });

  syncPlaybackControls();
  applyInputs();
}
