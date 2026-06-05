let video;
let titleFont;
let ocr;
let ibm;

// ─── EDIT HERE ───────────────────────────────────────────
const RW = 576;
const DITHER_RES = 300;

const TEXT = {
  handwritten: "imprint 2026",
  sub: "<LEFT BEHIND>\nYEARLY EXHIBITION\nAALTO BA DESIGN + MEDIA\n05.06.26 - 12.06.26",
  instruction: "Press <space> to take a picture!",
  footerCenter: "IMPRINT 2026",
  footerLeft: "AALTO",
  footerRight: "DESIGN IMPACT",
};

const SZ = {
  handwritten: 64,
  sub: 24,
  instruction: 18,
  timestamp: 24,
  footerCenter: 24,
  footerSmall: 18,
};

const PAD = 24;
const DIVIDER = "============================";
// ─────────────────────────────────────────────────────────

function preload() {
  titleFont = loadFont("AdobeHandwriting-Ernie.ttf");
  ocr = loadFont("OCR-A Regular.otf");
  ibm = loadFont("IBMPlexMono-Regular.ttf")
}

function setup() {
  let camW = RW - PAD * 2;
  let camH = floor(camW * 0.75);

let totalH = PAD
  + SZ.handwritten + 40      // title
  + SZ.sub * 4 + 40          // subtitle
  + 40                       // divider
  + SZ.instruction + 40      // instruction
  + camH + 16                // camera
  + SZ.timestamp + 40        // timestamp
  + 40                       // divider
  + SZ.footerCenter + 40     // footer center
  + 40                       // divider
  + SZ.footerSmall           // footer left/right
  + PAD;

  createCanvas(RW, totalH);
  video = createCapture(VIDEO);
  video.hide();
  textFont(ibm);
}

function draw() {
  background("white");

  let y = PAD;

  // ── handwritten title ──
  push();
  textFont(titleFont);
  textSize(SZ.handwritten);
  textAlign(LEFT, TOP);
  fill("black"); noStroke();
  text(TEXT.handwritten, PAD, y);
  y += SZ.handwritten + 40;
  pop();

  // ── subtitle ──
  textFont(ocr);
  textSize(SZ.sub);
  textAlign(CENTER, TOP);
  fill("black"); noStroke();
  text(TEXT.sub, RW / 2, y);
  y += SZ.sub * 4 + 40;

  // ── divider ──
  y = divider(y);

  // ── instruction ──
  textSize(SZ.instruction);
textAlign(CENTER, TOP);
text(TEXT.instruction, RW / 2, y);
  y += SZ.instruction + 40;

  // ── dithered camera ──
  let camW = RW - PAD * 2;
  let camH = floor(camW * 0.75);
  drawDithered(PAD, y, camW, camH);
  y += camH + 16;

  // ── timestamp ──
  let now = new Date().toLocaleString("en-GB", {
    year: "numeric", month: "2-digit", day: "2-digit",
    hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).replace(",", "");
  textFont(ocr);
  textSize(SZ.timestamp);
  fill("black"); noStroke();

textAlign(RIGHT, TOP);
text(now, RW - PAD, y);
  y += SZ.timestamp + 40;

  // ── divider ──
  y = divider(y);

  // ── footer center ──
  push();
  textFont(ocr);
  textSize(SZ.footerCenter);
  textAlign(CENTER, TOP);
  fill("black"); noStroke();
  text(TEXT.footerCenter, RW / 2, y);
  y += SZ.footerCenter + 40;
  pop();

  // ── divider ──
  y = divider(y);

  // ── footer left/right ──
  textFont(ibm);
  textSize(SZ.footerSmall);
  fill("black"); noStroke();
  textAlign(LEFT, TOP);
  text(TEXT.footerLeft, PAD, y);
  textAlign(RIGHT, TOP);
  text(TEXT.footerRight, RW - PAD, y);
}

function divider(y) {
  textFont(ibm);
  textSize(14);
  textAlign(LEFT, TOP);
  fill("black"); noStroke();
  
  let charW = textWidth("=");
  let count = floor(RW / charW);
  let str = "=".repeat(count);
  text(str, 0, y);
  return y + 40;
}

function drawDithered(xOffset, yOffset, boxW, boxH) {
  let vw = video.width;
  let vh = video.height;
  if (vw === 0 || vh === 0) return;

  video.loadPixels();

  let buf = new Float32Array(vw * vh);
  for (let j = 0; j < vh; j++) {
    for (let i = 0; i < vw; i++) {
      let srcI = vw - 1 - i;
      let idx = (srcI + j * vw) * 4;
      buf[i + j * vw] = video.pixels[idx] * 0.299
                       + video.pixels[idx+1] * 0.587
                       + video.pixels[idx+2] * 0.114;
    }
  }
  for (let j = 0; j < vh; j++) {
    for (let i = 0; i < vw; i++) {
      let idx = i + j * vw;
      let old = buf[idx];
      let nw = old < 128 ? 0 : 255;
      buf[idx] = nw;
      let err = (old - nw) / 8;
      for (let [di, dj] of [[1,0],[2,0],[-1,1],[0,1],[1,1],[0,2]]) {
        let ni = i+di, nj = j+dj;
        if (ni >= 0 && ni < vw && nj >= 0 && nj < vh)
          buf[ni + nj * vw] += err;
      }
    }
  }

  let step = max(1, floor(vw / DITHER_RES));
  let pw = (boxW / vw) * step;
  let ph = (boxH / vh) * step;
  noStroke();
  for (let j = 0; j < vh; j += step) {
    for (let i = 0; i < vw; i += step) {
      let val = buf[i + j * vw];
      fill(val, val, val);
      rect(xOffset + i * (boxW / vw), yOffset + j * (boxH / vh), pw + 0.5, ph + 0.5);
    }
  }
}

function keyPressed() {
  if (key === " ") {
    let canvas = document.querySelector("canvas");
    canvas.toBlob(function(blob) {
      let url = URL.createObjectURL(blob);
      let a = document.createElement("a");
      a.href = url;
      a.download = "photo.png";
      a.click();
      URL.revokeObjectURL(url);
    });
  }
}

function windowResized() {
  // fixed canvas — no resize
}