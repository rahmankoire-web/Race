
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const $ = id => document.getElementById(id);

let W, H;
let playing = false;
let score = 0;
let speed = 0;
let level = 1;
let playerX = 0;
let roadOffset = 0;
let traffic = [];
let spawn = 0;
let last = 0;

let keys = {
  left: false,
  right: false
};

let best = Number(
  localStorage.getItem("neonRacerBest") || 0
);

$("best").textContent = best;

function resize() {
  const r = canvas.getBoundingClientRect();
  const d = Math.min(devicePixelRatio || 1, 2);

  W = r.width;
  H = r.height;

  canvas.width = W * d;
  canvas.height = H * d;

  ctx.setTransform(d, 0, 0, d, 0, 0);
}

window.addEventListener("resize", resize);
resize();

function roadAt(y) {
  let t = y / H;
  let half = W * (0.12 + 0.36 * t);

  return {
    l: W / 2 - half,
    r: W / 2 + half,
    half
  };
}

function polygon(points, color) {
  ctx.beginPath();

  points.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p[0], p[1]);
    else ctx.lineTo(p[0], p[1]);
  });

  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawBackground() {

  let sky = ctx.createLinearGradient(0,0,0,H);

  sky.addColorStop(0,"#102c52");
  sky.addColorStop(0.6,"#397c9b");
  sky.addColorStop(1,"#315c45");

  ctx.fillStyle = sky;
  ctx.fillRect(0,0,W,H);

  let top = roadAt(H * 0.35);
  let bottom = roadAt(H);

  polygon([
    [top.l,H*0.35],
    [top.r,H*0.35],
    [bottom.r,H],
    [bottom.l,H]
  ],"#343d4b");

  polygon([
    [top.l-5,H*0.35],
    [top.l,H*0.35],
    [bottom.l,H],
    [bottom.l-15,H]
  ],"#d6d8cf");

  polygon([
    [top.r,H*0.35],
    [top.r+5,H*0.35],
    [bottom.r+15,H],
    [bottom.r,H]
  ],"#d6d8cf");

  // Road lane markings

  for(let lane=1;lane<=2;lane++) {

    for(let i=0;i<7;i++) {

      let y = H*0.38 +
      ((i*H*0.12 + roadOffset*1.8) % (H*0.65));

      let r = roadAt(y);

      let x = r.l +
      (r.r-r.l)*lane/3;

      ctx.fillStyle = "#fff0c4";

      ctx.fillRect(
        x-2,
        y,
        4,
        Math.max(8,24*y/H)
      );
    }
  }

}

function drawCar(x,y,w,h,color) {

  ctx.save();
  ctx.translate(x,y);

  // Car shadow

  ctx.fillStyle = "#0008";
  ctx.beginPath();
  ctx.ellipse(0,h*.42,w*.62,h*.16,0,0,Math.PI*2);
  ctx.fill();

  // Wheels

  ctx.fillStyle = "#10151c";

  for(let side of [-1,1]) {

    ctx.fillRect(
      side*w*.42-w*.09,
      -h*.25,
      w*.18,
      h*.42
    );

    ctx.fillRect(
      side*w*.42-w*.09,
      h*.05,
      w*.18,
      h*.34
    );
  }

  // Car body

  let gradient = ctx.createLinearGradient(
    -w/2,0,w/2,0
  );

  gradient.addColorStop(0,"#111d2a");
  gradient.addColorStop(.5,color);
  gradient.addColorStop(1,"#101a28");

  polygon([
    [-w*.43,h*.36],
    [-w*.5,h*.05],
    [-w*.4,-h*.3],
    [-w*.26,-h*.48],
    [w*.26,-h*.48],
    [w*.4,-h*.3],
    [w*.5,h*.05],
    [w*.43,h*.36]
  ],gradient);

  // Windscreen

  polygon([
    [-w*.29,-h*.28],
    [-w*.19,-h*.43],
    [w*.19,-h*.43],
    [w*.29,-h*.28],
    [w*.25,-h*.04],
    [-w*.25,-h*.04]
  ],"#183b51");

  // Headlights

  ctx.fillStyle = "#eaffff";

  ctx.fillRect(-w*.36,h*.23,w*.19,h*.07);
  ctx.fillRect(w*.17,h*.23,w*.19,h*.07);

  // Rear lights

  ctx.fillStyle = "#ff344c";

  ctx.fillRect(-w*.36,-h*.42,w*.17,h*.05);
  ctx.fillRect(w*.19,-h*.42,w*.17,h*.05);

  ctx.restore();
}

function draw() {

  drawBackground();

  let py = H * .82;
  let road = roadAt(py);

  let carW = Math.max(34,W*.105);
  let carH = carW*1.55;

  let px = W/2 + playerX*road.half*.72;

  // Traffic cars

  traffic.forEach(t => {

    let y = t.y*H;
    let r = roadAt(y);

    let x = r.l +
    (r.r-r.l)*(t.lane/3);

    drawCar(
      x,y,
      carW*.88,
      carH*.9,
      t.color
    );

  });

  // Player car

  drawCar(
    px,
    py,
    carW,
    carH,
    "#08bce8"
  );
}

function update(dt) {

  if(!playing) return;

  speed = Math.min(220,95+score/35);

  level = 1+Math.floor(score/500);

  let steer =
  (keys.right ? 1 : 0) -
  (keys.left ? 1 : 0);

  playerX += steer*dt*1.65;

  playerX = Math.max(
    -.83,
    Math.min(.83,playerX)
  );

  roadOffset =
  (roadOffset+dt*(H*.48+speed*.65))%(H*.48);

  score += dt*speed*.42;

  spawn -= dt;

  if(spawn<=0) {

    traffic.push({
      y:.36,
      lane:Math.floor(Math.random()*3),
      color:[
        "#ff514f",
        "#ffc33d",
        "#a67aff",
        "#43d68c",
        "#e9edf4"
      ][Math.floor(Math.random()*5)]
    });

    spawn = Math.max(
      .52,
      1.18-score/5000
    )*(.8+Math.random()*.45);
  }

  traffic.forEach(t => {
    t.y += dt*(.34+speed/430);
  });

  traffic = traffic.filter(t=>t.y<1.18);

  // Collision detection

  const px = W/2 +
  playerX*roadAt(H*.82).half*.72;

  const py = H*.82;
  const cw = Math.max(34,W*.105);

  for(const t of traffic) {

    let y = t.y*H;

    if(Math.abs(y-py)<cw*1.05) {

      let r = roadAt(y);

      let x = r.l +
      (r.r-r.l)*(t.lane/3);

      if(Math.abs(x-px)<cw*.72) {
        crash();
        break;
      }
    }
  }

  $("score").textContent =
  String(Math.floor(score)).padStart(5,"0");

  $("speed").textContent = Math.floor(speed);

  $("level").textContent = level;
}

function crash() {

  playing = false;

  let finalScore = Math.floor(score);

  if(finalScore>best) {

    best = finalScore;

    localStorage.setItem(
      "neonRacerBest",
      best
    );

    $("best").textContent = best;
  }

  $("overlay-title").textContent = "GAME OVER";

  $("overlay-text").textContent =
  "Your score: "+finalScore+
  ". Try again!";

  $("start").textContent = "RACE AGAIN ▶";

  $("overlay").classList.remove("hidden");
}

function startGame() {

  score = 0;
  speed = 0;
  level = 1;
  playerX = 0;

  traffic = [];
  spawn = .6;

  playing = true;

  last = performance.now();

  $("overlay").classList.add("hidden");
}

$("start").addEventListener(
  "click",
  startGame
);

// Mobile controls

function hold(which,on) {

  keys[which] = on;
  $(which).classList.toggle("pressed",on);
}

["left","right"].forEach(id => {

  let el = $(id);

  el.addEventListener("pointerdown",e => {
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    hold(id,true);
  });

  ["pointerup","pointercancel","lostpointercapture"]
  .forEach(ev => {
    el.addEventListener(ev,()=>hold(id,false));
  });

});

// Computer keyboard controls

window.addEventListener("keydown",e => {

  if(e.key==="ArrowLeft" || e.key==="a")
    keys.left=true;

  if(e.key==="ArrowRight" || e.key==="d")
    keys.right=true;
});

window.addEventListener("keyup",e => {

  if(e.key==="ArrowLeft" || e.key==="a")
    keys.left=false;

  if(e.key==="ArrowRight" || e.key==="d")
    keys.right=false;
});

window.addEventListener("blur",()=>{
  keys.left=false;
  keys.right=false;
});

// Main game loop

function loop(time) {

  let dt = Math.min(
    (time-last)/1000 || 0,
    .04
  );

  last = time;

  update(dt);
  draw();

  requestAnimationFrame(loop);
}

draw();
requestAnimationFrame(loop);
