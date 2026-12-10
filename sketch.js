//Scent Match
//Real scents will be held infront of user and they will pick a card that best represent the memory that scent brings back

const COLORS = {
  bg:        [27, 40, 48],
  title:     [240, 244, 240],
  muted:     [184, 202, 206],
  accent:    [226, 196, 140],
  cardText:  [22, 32, 38],
  outline:   [214, 236, 230],
};

//Fills the window with the canvas and scales content to fit
const DESIGN_W = 800;
const DESIGN_H = 600;
let viewScale = 1;
let viewX = 0;
let viewY = 0;

function updateView() {
  viewScale = min(width / DESIGN_W, height / DESIGN_H);
  viewX = (width - DESIGN_W * viewScale) / 2;
  viewY = (height - DESIGN_H * viewScale) / 2;
}

//State machine
let state = "start";
let currentScent = 0;
let picks = [];


//If a picture is missing, the card just shows its color block.
const cards = [
  { label: "Kitchen",     col: [226, 205, 168], file: "images/kitchen01",     pic: null, failed: false },
  { label: "Firepit",     col: [230, 190, 170], file: "images/fire01",        pic: null, failed: false },
  { label: "Garden",      col: [168, 198, 178], file: "images/garden02",      pic: null, failed: false },
  { label: "White Chair", col: [190, 182, 214], file: "images/white_chair01", pic: null, failed: false },
  { label: "Christmas",   col: [160, 205, 200], file: "images/christmas01",   pic: null, failed: false },
  { label: "Doctors",     col: [164, 190, 210], file: "images/doctors01",     pic: null, failed: false },
];

const IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".gif"];

//The scents the helper holds up
const scents = [
  { name: "Smell 1", real: "Coffee" },
  { name: "Smell 2", real: "Holiday Fireside" },
  { name: "Smell 3", real: "Gardenia Lily" },
  { name: "Smell 4", real: "Summer Citrus" },
  { name: "Smell 5", real: "Christmas Tree" },
  { name: "Smell 6", real: "Doctors" },
];

const SHOW_CARD_NAMES = false;

//Grid layout for cards
const CARD_W = 200;
const CARD_H = 200;
const GAP = 24;
const COLS = 3;
const GRID_TOP = 105;

function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont("Georgia");
  updateView();
  loadCardImages();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  updateView();
}

//Loads each card's picture
function loadCardImages() {
  for (let c of cards) {
    tryLoadImage(c, 0);
  }
}

//Tries the card's file with each extension in turn until one loads.
function tryLoadImage(c, n) {
  if (n >= IMAGE_EXTENSIONS.length) {
    c.failed = true;
    console.warn("Scent Match: no picture found for " + c.label + " (looked for " + c.file + ".jpg / .png / ...)");
    return;
  }
  loadImage(
    c.file + IMAGE_EXTENSIONS[n],
    (img) => { c.pic = img; },
    () => { tryLoadImage(c, n + 1); }
  );
}

//Main loop for program
function draw() {
  background(COLORS.bg);

  push();
  translate(viewX, viewY);
  scale(viewScale);

  if (state === "start") {
    drawStart();
  } else if (state === "prompt") {
    drawPrompt();
  } else if (state === "choose") {
    drawChoose();
  } else if (state === "reveal") {
    drawReveal();
  } else if (state === "summary") {
    drawSummary();
  }

  pop();
}

//Custom function to draw a card with a label, highlight, and picture
function drawCard(x, y, w, h, col, label, highlight, pic) {
  push();

  if (!SHOW_CARD_NAMES) {
    label = "";
  }

  if (pic) {
    //Picture card
    let band = constrain(h * 0.2, 28, 56);
    let ctx = drawingContext;
    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x, y, w, h, 12);
    } else {
      ctx.rect(x, y, w, h);
    }
    ctx.clip();

    let s = max(w / pic.width, h / pic.height);
    let sw = w / s;
    let sh = h / s;
    image(pic, x, y, w, h, (pic.width - sw) / 2, (pic.height - sh) / 2, sw, sh);

    if (label !== "") {
      ctx.fillStyle = "rgba(" + COLORS.bg[0] + "," + COLORS.bg[1] + "," + COLORS.bg[2] + ",0.86)";
      ctx.fillRect(x, y + h - band, w, band);
    }
    ctx.restore();

    if (label !== "") {
      noStroke();
      fill(COLORS.title);
      textAlign(CENTER, CENTER);
      textSize(constrain(w * 0.09, 13, 26));
      text(label, x + 6, y + h - band, w - 12, band);
    }

    noFill();
  } else {
    //Color block card to use while picture loads or if picture is missing
    noStroke();
    fill(col);
    rect(x, y, w, h, 12);

    if (label !== "") {
      fill(COLORS.cardText);
      textAlign(CENTER, CENTER);
      textSize(constrain(w * 0.11, 11, 26));
      text(label, x + 8, y + 8, w - 16, h - 16);
    }
    noFill();
  }

  //Outline on top of either kind of card
  if (highlight) {
    stroke(COLORS.outline);
    strokeWeight(6);
  } else {
    stroke(255, 255, 255, 90);
    strokeWeight(1.5);
  }
  rect(x, y, w, h, 12);
  pop();
}

//Makes text centered and at a given height
function drawCenteredText(str, y, size, col) {
  push();
  noStroke();
  fill(col);
  textAlign(CENTER, CENTER);
  textSize(size);
  text(str, DESIGN_W / 2, y);
  pop();
}

//Returns the top-left corner of card number i in the 3x2 grid.
function cardPosition(i) {
  let gridW = COLS * CARD_W + (COLS - 1) * GAP;
  let startX = (DESIGN_W - gridW) / 2;
  let col = i % COLS;
  let row = floor(i / COLS);
  return {
    x: startX + col * (CARD_W + GAP),
    y: GRID_TOP + row * (CARD_H + GAP),
  };
}

//True if point is inside the rectangle.
function isInside(px, py, x, y, w, h) {
  return px > x && px < x + w && py > y && py < y + h;
}

//Returns which card the mouse is over, or -1 if none.
function hoveredCard() {
  let mx = (mouseX - viewX) / viewScale;
  let my = (mouseY - viewY) / viewScale;
  for (let i = 0; i < cards.length; i++) {
    let p = cardPosition(i);
    if (isInside(mx, my, p.x, p.y, CARD_W, CARD_H)) {
      return i;
    }
  }
  return -1;
}

//Screens
function drawStart() {
  drawCenteredText("Scent Match", 245, 56, COLORS.title);
  drawCenteredText("Smell a scent. Pick the memory it brings back.", 310, 20, COLORS.muted);
  drawCenteredText("Click to begin", 400, 22, COLORS.title);

  //Only shows if a picture could not be found
  let missing = cards.filter((c) => c.failed).map((c) => c.file);
  if (missing.length > 0) {
    drawCenteredText("Couldn't find: " + missing.join(", ") + "  (.jpg or .png)", 560, 13, COLORS.accent);
  }

  //Researcher hint
  drawCenteredText("Researcher: press E to export results to Excel (" + resultsLog.length + " saved)", 584, 12, COLORS.muted);
}

function drawPrompt() {
  let s = scents[currentScent];
  drawCenteredText("Scent " + (currentScent + 1) + " of " + scents.length, 120, 24, COLORS.muted);
  drawCenteredText("Hold the jar of", 220, 28, COLORS.title);
  drawCenteredText(s.name, 290, 64, COLORS.accent);
  drawCenteredText("near and let it be smelled.", 360, 28, COLORS.title);
  drawCenteredText("Press SPACE when ready", 500, 20, COLORS.muted);
}

function drawChoose() {
  drawCenteredText("Which memory fits this scent?", 38, 30, COLORS.title);
  drawCenteredText("There are no wrong answers.", 74, 18, COLORS.muted);

  let hover = hoveredCard();
  for (let i = 0; i < cards.length; i++) {
    let p = cardPosition(i);

    let label = cards[i].pic ? "" : cards[i].label;
    drawCard(p.x, p.y, CARD_W, CARD_H, cards[i].col, label, i === hover, cards[i].pic);
  }
}

function drawReveal() {
  let s = scents[currentScent];
  let picked = picks[currentScent];

  drawCenteredText(s.name, 60, 30, COLORS.accent);

  //Big version of the picked card
  drawCard(DESIGN_W / 2 - 190, 100, 380, 380, cards[picked].col, cards[picked].label, false, cards[picked].pic);

  drawCenteredText("Click or press SPACE to continue", 540, 18, COLORS.muted);
}

function drawSummary() {
  drawCenteredText("Your memories", 60, 36, COLORS.title);

  //One card per scent in a 3 x 2 grid
  let w = 150;
  let gapX = 40;
  let gapY = 50;
  let startX = (DESIGN_W - (3 * w + 2 * gapX)) / 2;
  for (let i = 0; i < scents.length; i++) {
    let x = startX + (i % 3) * (w + gapX);
    let y = 110 + floor(i / 3) * (w + gapY);
    let c = cards[picks[i]];
    drawCard(x, y, w, w, c.col, c.label, false, c.pic);
    drawCenteredTextAt(scents[i].name, x + w / 2, y + w + 20, 18, COLORS.muted);
  }

  drawCenteredText("Click to start over", 550, 20, COLORS.title);
}

function drawCenteredTextAt(str, x, y, size, col) {
  push();
  noStroke();
  fill(col);
  textAlign(CENTER, CENTER);
  textSize(size);
  text(str, x, y);
  pop();
}

//Input
function mousePressed() {
  if (state === "start") {
    participantId = newParticipantId();
    state = "prompt";
  } else if (state === "choose") {
    let i = hoveredCard();
    if (i !== -1) {
      picks[currentScent] = i;
      recordChoice(currentScent, i);
      state = "reveal";
    }
  } else if (state === "reveal") {
    nextScent();
  } else if (state === "summary") {
    restart();
  }
}

function keyPressed() {
  if (key === " ") {
    if (state === "prompt") {
      chooseStartedAt = millis();
      state = "choose";
    } else if (state === "reveal") {
      nextScent();
    }
    return false; //stops the page from scrolling on SPACE
  }

  //Researcher shortcut: E exports the saved results
  if ((key === "e" || key === "E") && (state === "start" || state === "summary")) {
    exportResults();
  }
}

//Flow helpers
function nextScent() {
  currentScent++;
  if (currentScent >= scents.length) {
    state = "summary";
  } else {
    state = "prompt";
  }
}

function restart() {
  currentScent = 0;
  picks = [];
  state = "start";
}

//Results log
const LOG_KEY = "scentMatchResults";
let resultsLog = loadLog();
let participantId = "";       //ID for the current run
let chooseStartedAt = 0;

function loadLog() {
  try {
    let saved = localStorage.getItem(LOG_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch (e) {
    return [];
  }
}

function saveLog() {
  try {
    localStorage.setItem(LOG_KEY, JSON.stringify(resultsLog));
  } catch (e) {
    console.warn("Scent Match: could not save results in this browser, export before closing the page.");
  }
}

//Participant ID. Adding one higher than the highest one already saved
function newParticipantId() {
  let highest = 0;
  for (let r of resultsLog) {
    let n = parseInt(String(r.participant).slice(1), 10);
    if (n > highest) {
      highest = n;
    }
  }
  return "P" + String(highest + 1).padStart(3, "0");
}

//Columns for the results file
function recordChoice(scentIndex, cardIndex) {
  resultsLog.push({
    participant: participantId,
    Scent_Number: scentIndex + 1,
    Scent_Shown: scents[scentIndex].name,
    Real_Scent: scents[scentIndex].real,
    Card_Chosen: cards[cardIndex].label,
    Card_File: cards[cardIndex].file,
    Seconds_to_Choose: Math.round((millis() - chooseStartedAt) / 100) / 10,
  });
  saveLog();
}

//Denies the user to download results without any data saved
function exportResults() {
  if (resultsLog.length === 0) {
    alert("No results saved yet.");
    return;
  }

//Downloads the results as an spreedsheet
  if (typeof XLSX !== "undefined") {
    let sheet = XLSX.utils.json_to_sheet(resultsLog);
    sheet["!cols"] = [
      { wch: 12 }, { wch: 13 }, { wch: 12 },
      { wch: 18 }, { wch: 16 }, { wch: 24 }, { wch: 18 },
    ];
    let book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, "Results");
    XLSX.writeFile(book, "Scent Match Results" + ".xlsx");
  } else {
    let headers = Object.keys(resultsLog[0]);
    let lines = [headers.join(",")];
    for (let r of resultsLog) {
      lines.push(headers.map((h) => '"' + String(r[h]).replace(/"/g, '""') + '"').join(","));
    }
    saveStrings(lines, "Scent Match Results" , "csv");
  }
}