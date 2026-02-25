const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const healthValue = document.getElementById("healthValue");
const powerValue = document.getElementById("powerValue");
const formValue = document.getElementById("formValue");
const checkpointValue = document.getElementById("checkpointValue");
const goalValue = document.getElementById("goalValue");
const characterSelect = document.getElementById("characterSelect");
const restartButton = document.getElementById("restartButton");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const GRAVITY = 0.48;
const MAX_FALL = 14;

const characters = [
  { id: "cubey", name: "Cubey (Hero)", role: "Balanced", color: "#98e8ff", speed: 5.2, jump: 12, healthBonus: 0, meltMult: 1, coolRate: 0.01, cooldown: 220, duration: 90, powerDesc: "Frost burst" },
  { id: "glacier", name: "Glacier (Tank)", role: "Tank", color: "#c0f0ff", speed: 4.2, jump: 10.7, healthBonus: 30, meltMult: 0.73, coolRate: 0.009, cooldown: 260, duration: 130, powerDesc: "Ice armor" },
  { id: "mist", name: "Mist Runner", role: "Scout", color: "#8ce0ff", speed: 6.1, jump: 12.7, healthBonus: -5, meltMult: 1.08, coolRate: 0.012, cooldown: 180, duration: 70, powerDesc: "Dash + glide" },
  { id: "cryo", name: "Cryo Engineer", role: "Support", color: "#9dd7ff", speed: 4.8, jump: 11.5, healthBonus: 10, meltMult: 0.95, coolRate: 0.014, cooldown: 230, duration: 100, powerDesc: "Cooling aura" },
  { id: "shard", name: "Shard Ninja", role: "Crit", color: "#8cf6ff", speed: 5.9, jump: 13.1, healthBonus: -8, meltMult: 1.05, coolRate: 0.01, cooldown: 170, duration: 60, powerDesc: "Double jump" },
  { id: "warden", name: "Polar Warden", role: "Tank", color: "#d8f8ff", speed: 4.5, jump: 10.9, healthBonus: 22, meltMult: 0.82, coolRate: 0.015, cooldown: 280, duration: 120, powerDesc: "Regen surge" },
  { id: "wave", name: "Wave Rider", role: "Control", color: "#7edbff", speed: 5.6, jump: 11.8, healthBonus: 0, meltMult: 0.94, coolRate: 0.01, cooldown: 200, duration: 90, powerDesc: "Lava dampener" },
  { id: "storm", name: "Storm Skater", role: "Speed", color: "#6ec8ff", speed: 6.3, jump: 12.2, healthBonus: -10, meltMult: 1.15, coolRate: 0.008, cooldown: 150, duration: 65, powerDesc: "Wind slide" },
  { id: "monk", name: "Ice Monk", role: "Support", color: "#b5ebff", speed: 4.9, jump: 11.4, healthBonus: 12, meltMult: 0.9, coolRate: 0.018, cooldown: 240, duration: 110, powerDesc: "Melt reset" },
  { id: "forge", name: "Frost Forge", role: "Bruiser", color: "#a7f2ff", speed: 5.1, jump: 11.2, healthBonus: 16, meltMult: 0.88, coolRate: 0.012, cooldown: 250, duration: 95, powerDesc: "Crush strike" }
];

const level = {
  platforms: [
    { x: 0, y: 650, w: WIDTH, h: 70, type: "ground" },
    { x: 300, y: 500, w: 480, h: 36, type: "bridge" },
    { x: 870, y: 390, w: 390, h: 34, type: "ledge" },
    { x: 120, y: 560, w: 160, h: 26 },
    { x: 640, y: 430, w: 170, h: 24 }
  ],
  lavaPools: [
    { x: 0, y: 670, w: WIDTH, h: 50, heat: 0.23 },
    { x: 560, y: 530, w: 120, h: 20, heat: 0.16 }
  ],
  lavaFalls: [
    { x: 730, y: 120, w: 22, h: 420, heat: 0.18 },
    { x: 512, y: 70, w: 22, h: 438, heat: 0.16 }
  ],
  geysers: [
    { x: 140, y: 600, w: 44, h: 90, heat: 0.17 }
  ],
  coolingChambers: [
    { x: 1010, y: 300, w: 210, h: 90, name: "Cooling Chamber", active: false },
    { x: 380, y: 448, w: 84, h: 52, name: "Cryo Nest", active: false }
  ],
  shards: [
    { x: 675, y: 390, r: 11, picked: false },
    { x: 225, y: 520, r: 11, picked: false },
    { x: 950, y: 355, r: 11, picked: false },
    { x: 460, y: 460, r: 11, picked: false }
  ],
  rocks: [
    { x: 760, y: 150, r: 18, speed: 1.9 },
    { x: 535, y: 100, r: 16, speed: 1.5 }
  ],
  goal: { x: 1080, y: 315, w: 100, h: 75 }
};

const input = { left: false, right: false, jump: false };
let frame = 0;
let gameState = "running";

const player = {
  x: 360,
  y: 454,
  w: 44,
  h: 46,
  vx: 0,
  vy: 0,
  onGround: false,
  health: 100,
  maxHealth: 100,
  evolution: 0,
  evolutionStage: "Cube",
  checkpoint: { x: 360, y: 454, label: "Start" },
  currentCharacter: characters[0],
  powerCooldown: 0,
  powerTimer: 0,
  invuln: 20,
  jumpBuffer: false,
  tempSpeed: 0,
  shield: false,
  aura: false,
  dampenLava: false,
  regen: false,
  dash: false,
  doubleJumpReady: false,
  windSlide: false
};

function populateCharacters() {
  characters.forEach((character) => {
    const option = document.createElement("option");
    option.value = character.id;
    option.textContent = `${character.name} — ${character.powerDesc}`;
    characterSelect.appendChild(option);
  });
}

function chooseCharacter(id) {
  const hero = characters.find((item) => item.id === id) || characters[0];
  player.currentCharacter = hero;
  player.maxHealth = Math.max(70, 100 + hero.healthBonus);
  hardReset();
}

function hardReset() {
  player.health = player.maxHealth;
  player.evolution = 0;
  player.evolutionStage = "Cube";
  player.checkpoint = { x: 360, y: 454, label: "Start" };
  checkpointValue.textContent = player.checkpoint.label;
  goalValue.textContent = "Not Reached";
  gameState = "running";
  level.coolingChambers.forEach((chamber) => { chamber.active = false; });
  level.shards.forEach((shard) => { shard.picked = false; });
  resetToCheckpoint();
}

function resetToCheckpoint() {
  player.x = player.checkpoint.x;
  player.y = player.checkpoint.y;
  player.vx = 0;
  player.vy = 0;
  player.invuln = 30;
  player.doubleJumpReady = true;
  player.jumpBuffer = false;
  player.tempSpeed = 0;
  player.shield = false;
  player.aura = false;
  player.dampenLava = false;
  player.regen = false;
  player.dash = false;
  player.windSlide = false;
}

function activatePower() {
  if (player.powerCooldown > 0 || gameState !== "running") return;
  const id = player.currentCharacter.id;
  player.powerTimer = player.currentCharacter.duration;
  player.powerCooldown = player.currentCharacter.cooldown;
  player.tempSpeed = 0;

  if (id === "cubey") player.tempSpeed = 2.2;
  if (id === "glacier") player.shield = true;
  if (id === "mist") { player.dash = true; player.windSlide = true; player.tempSpeed = 1.6; }
  if (id === "cryo") player.aura = true;
  if (id === "shard") player.doubleJumpReady = true;
  if (id === "warden") player.regen = true;
  if (id === "wave") player.dampenLava = true;
  if (id === "storm") { player.windSlide = true; player.tempSpeed = 2.1; }
  if (id === "monk") player.health = Math.min(player.maxHealth, player.health + 30);
  if (id === "forge") player.shield = true;
}

function intersects(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function applyMovement() {
  if (gameState !== "running") return;

  const hero = player.currentCharacter;
  const moveSpeed = hero.speed + player.tempSpeed;
  player.vx = (input.left ? -moveSpeed : 0) + (input.right ? moveSpeed : 0);

  if (player.jumpBuffer) {
    const jumpStrength = hero.jump + (player.evolutionStage === "Titan" ? 1 : 0);
    if (player.onGround) {
      player.vy = -jumpStrength;
      player.onGround = false;
    } else if (player.doubleJumpReady && (hero.id === "shard" || player.evolutionStage === "Titan")) {
      player.vy = -(jumpStrength - 1.2);
      player.doubleJumpReady = false;
    }
    player.jumpBuffer = false;
  }

  player.vy += GRAVITY;
  if (player.windSlide && player.vy > 3.1) player.vy = 3.1;
  player.vy = Math.min(player.vy, MAX_FALL);

  player.x += player.vx;
  player.y += player.vy;

  if (player.x < 0) player.x = 0;
  if (player.x + player.w > WIDTH) player.x = WIDTH - player.w;
  if (player.y > HEIGHT + 100) {
    player.health -= 16;
    resetToCheckpoint();
  }

  resolvePlatforms();
  applyHazardsAndCooling();
  applyShardCollection();
  moveMagmaRocks();
  applyGoal();
  updateEvolution();

  if (player.powerTimer > 0) {
    player.powerTimer -= 1;
  } else {
    player.tempSpeed = 0;
    player.shield = false;
    player.aura = false;
    player.dampenLava = false;
    player.regen = false;
    player.dash = false;
    player.windSlide = false;
  }

  player.powerCooldown = Math.max(0, player.powerCooldown - 1);
  player.invuln = Math.max(0, player.invuln - 1);

  if (player.health <= 0) {
    player.health = 0;
    goalValue.textContent = "Melted";
    gameState = "melted";
  }

  healthValue.textContent = Math.round(player.health);
  powerValue.textContent = player.powerCooldown > 0 ? `Cooldown ${player.powerCooldown}` : "Ready";
  formValue.textContent = player.evolutionStage;
}

function resolvePlatforms() {
  player.onGround = false;
  for (const platform of level.platforms) {
    if (!intersects(player, platform)) continue;

    const prevBottom = player.y + player.h - player.vy;
    if (prevBottom <= platform.y + 3 && player.vy >= 0) {
      player.y = platform.y - player.h;
      player.vy = 0;
      player.onGround = true;
      player.doubleJumpReady = true;
    } else if (player.y >= platform.y + platform.h - 5 && player.vy < 0) {
      player.y = platform.y + platform.h;
      player.vy = 0;
    } else if (player.x + player.w / 2 < platform.x + platform.w / 2) {
      player.x = platform.x - player.w;
    } else {
      player.x = platform.x + platform.w;
    }
  }
}

function applyHazardsAndCooling() {
  let heat = 0.055 * player.currentCharacter.meltMult;
  let cooling = player.currentCharacter.coolRate;

  if (player.evolutionStage === "Guardian") cooling += 0.01;
  if (player.evolutionStage === "Titan") cooling += 0.017;
  if (player.aura) cooling += 0.18;
  if (player.regen) cooling += 0.08;

  for (const pool of level.lavaPools) {
    if (intersects(player, pool)) {
      if (!player.dash) {
        heat += pool.heat * (player.dampenLava ? 0.45 : 1);
      }
      player.vy = -5;
    }
  }

  for (const fall of level.lavaFalls) {
    if (intersects(player, fall) && !player.dash) {
      heat += fall.heat * (player.dampenLava ? 0.5 : 1);
    }
  }

  for (const geyser of level.geysers) {
    if (intersects(player, geyser) && !player.dash) {
      heat += geyser.heat;
      player.vy = -8;
    }
  }

  for (const chamber of level.coolingChambers) {
    if (intersects(player, chamber)) {
      chamber.active = true;
      cooling += 0.24;
      player.health = Math.min(player.maxHealth, player.health + 0.2);
      player.checkpoint = { x: chamber.x + 32, y: chamber.y - 45, label: chamber.name };
      checkpointValue.textContent = chamber.name;
      player.evolution += 0.28;
    }
  }

  if (player.shield) heat *= 0.48;
  const net = heat - cooling;
  player.health -= net;
  if (player.invuln > 0 && net > 0) player.health += net * 0.75;
  player.health = Math.min(player.maxHealth, player.health);
}

function applyShardCollection() {
  for (const shard of level.shards) {
    if (shard.picked) continue;
    const pickup = { x: shard.x - shard.r, y: shard.y - shard.r, w: shard.r * 2, h: shard.r * 2 };
    if (!intersects(player, pickup)) continue;

    shard.picked = true;
    player.health = Math.min(player.maxHealth, player.health + 10);
    player.evolution += 8;
    player.powerCooldown = Math.max(0, player.powerCooldown - 55);
  }
}

function moveMagmaRocks() {
  level.rocks.forEach((rock, index) => {
    rock.y += rock.speed;
    rock.x += Math.sin((frame + index * 14) * 0.05) * 0.9;

    if (rock.y > 630) {
      rock.y = 70;
      rock.x = index === 0 ? 760 : 535;
    }

    const hitbox = { x: rock.x - rock.r, y: rock.y - rock.r, w: rock.r * 2, h: rock.r * 2 };
    if (intersects(player, hitbox) && player.invuln === 0 && !player.dash) {
      player.health -= 8;
      player.vy = -6;
      player.invuln = 25;
    }
  });
}

function applyGoal() {
  if (intersects(player, level.goal)) {
    goalValue.textContent = "Reached";
    gameState = "won";
  }
}

function updateEvolution() {
  player.evolution += 0.013;
  if (player.evolution < 28) {
    player.evolutionStage = "Cube";
    player.w = 44;
    player.h = 46;
  } else if (player.evolution < 65) {
    player.evolutionStage = "Guardian";
    player.w = 48;
    player.h = 62;
  } else {
    player.evolutionStage = "Titan";
    player.w = 56;
    player.h = 74;
  }
}

function drawBackdrop() {
  const bg = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  bg.addColorStop(0, "#2d1716");
  bg.addColorStop(0.5, "#56281d");
  bg.addColorStop(1, "#130d14");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // cave strokes
  ctx.strokeStyle = "#1a0909";
  ctx.lineWidth = 4;
  for (let i = 0; i < 8; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 160 + 30, 0);
    ctx.lineTo(i * 145 + 10, 120 + (i % 2) * 60);
    ctx.stroke();
  }

  // volcano cone
  ctx.fillStyle = "#5a2a1d";
  ctx.beginPath();
  ctx.moveTo(170, 580);
  ctx.lineTo(430, 280);
  ctx.lineTo(620, 580);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#ff7d2a";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(438, 300);
  ctx.lineTo(438, 456);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(470, 338);
  ctx.lineTo(550, 535);
  ctx.stroke();
}

function drawWorld() {
  // lava pools
  level.lavaPools.forEach((pool) => {
    const lava = ctx.createLinearGradient(pool.x, pool.y, pool.x, pool.y + pool.h);
    lava.addColorStop(0, "#ffd633");
    lava.addColorStop(0.45, "#ff932a");
    lava.addColorStop(1, "#e24809");
    ctx.fillStyle = lava;
    ctx.fillRect(pool.x, pool.y, pool.w, pool.h);

    for (let x = pool.x; x < pool.x + pool.w; x += 35) {
      ctx.fillStyle = "rgba(255, 228, 120, 0.38)";
      ctx.beginPath();
      ctx.arc(x, pool.y + 8 + Math.sin((frame + x) * 0.08) * 3, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // platforms with magma cracks
  level.platforms.forEach((platform) => {
    ctx.fillStyle = platform.type === "ground" ? "#2b1b1f" : "#3c241f";
    ctx.fillRect(platform.x, platform.y, platform.w, platform.h);

    ctx.strokeStyle = "#ff7a30";
    ctx.lineWidth = 2;
    for (let i = 0; i < platform.w; i += 32) {
      const y = platform.y + 8 + ((i / 32) % 2) * 10;
      ctx.beginPath();
      ctx.moveTo(platform.x + i, y);
      ctx.lineTo(platform.x + i + 20, y + 7);
      ctx.stroke();
    }
  });

  level.lavaFalls.forEach((fall) => {
    const stream = ctx.createLinearGradient(fall.x, fall.y, fall.x, fall.y + fall.h);
    stream.addColorStop(0, "#ffd966");
    stream.addColorStop(0.4, "#ff8f2d");
    stream.addColorStop(1, "#a41408");
    ctx.fillStyle = stream;
    ctx.fillRect(fall.x, fall.y, fall.w, fall.h);
  });

  level.geysers.forEach((geyser) => {
    ctx.fillStyle = "#ff6d22";
    const pulse = Math.sin(frame * 0.15) * 16;
    ctx.beginPath();
    ctx.moveTo(geyser.x, geyser.y + geyser.h);
    ctx.quadraticCurveTo(geyser.x + geyser.w / 2, geyser.y - pulse, geyser.x + geyser.w, geyser.y + geyser.h);
    ctx.closePath();
    ctx.fill();
  });

  level.coolingChambers.forEach((chamber) => {
    const glow = chamber.active ? 0.9 : 0.55;
    const frost = ctx.createLinearGradient(chamber.x, chamber.y, chamber.x, chamber.y + chamber.h);
    frost.addColorStop(0, `rgba(173, 255, 255, ${glow})`);
    frost.addColorStop(1, "rgba(85, 200, 255, 0.52)");
    ctx.fillStyle = frost;
    ctx.fillRect(chamber.x, chamber.y, chamber.w, chamber.h);
    ctx.strokeStyle = "#d8fdff";
    ctx.lineWidth = 3;
    ctx.strokeRect(chamber.x, chamber.y, chamber.w, chamber.h);
  });

  level.shards.forEach((shard) => {
    if (shard.picked) return;
    ctx.fillStyle = "#bff8ff";
    const pulse = Math.sin((frame + shard.x) * 0.11) * 0.25 + 1;
    ctx.beginPath();
    ctx.moveTo(shard.x, shard.y - shard.r * pulse);
    ctx.lineTo(shard.x + shard.r * pulse * 0.65, shard.y);
    ctx.lineTo(shard.x, shard.y + shard.r * pulse);
    ctx.lineTo(shard.x - shard.r * pulse * 0.65, shard.y);
    ctx.closePath();
    ctx.fill();
  });

  // falling magma rocks
  level.rocks.forEach((rock) => {
    ctx.fillStyle = "#b83212";
    ctx.beginPath();
    ctx.arc(rock.x, rock.y, rock.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffaf5d";
    ctx.stroke();
  });
}

function drawPlayer() {
  const { x, y, w, h } = player;
  const tint = player.currentCharacter.color;

  if (player.evolutionStage === "Cube") {
    ctx.fillStyle = tint;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.fillRect(x + 5, y + 5, w * 0.5, h * 0.45);
    ctx.fillStyle = "#0f3552";
    ctx.fillRect(x + w * 0.26, y + h * 0.43, 4, 6);
    ctx.fillRect(x + w * 0.6, y + h * 0.43, 4, 6);
    ctx.fillRect(x + w * 0.36, y + h * 0.68, 12, 3);
  } else {
    ctx.fillStyle = tint;
    ctx.fillRect(x + w * 0.22, y, w * 0.56, h * 0.38); // head
    ctx.fillRect(x + w * 0.18, y + h * 0.38, w * 0.64, h * 0.38); // torso
    ctx.fillRect(x + w * 0.1, y + h * 0.4, w * 0.18, h * 0.3); // left arm
    ctx.fillRect(x + w * 0.72, y + h * 0.4, w * 0.18, h * 0.3); // right arm
    ctx.fillRect(x + w * 0.26, y + h * 0.74, w * 0.18, h * 0.26); // left leg
    ctx.fillRect(x + w * 0.56, y + h * 0.74, w * 0.18, h * 0.26); // right leg

    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(x + w * 0.3, y + h * 0.07, w * 0.34, h * 0.1);

    if (player.evolutionStage === "Titan") {
      ctx.strokeStyle = "#d9fdff";
      ctx.lineWidth = 3;
      ctx.strokeRect(x + w * 0.07, y + h * 0.37, w * 0.86, h * 0.5);
      ctx.lineWidth = 1;
    }
  }

  if (player.shield) {
    ctx.strokeStyle = "#e8ffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, Math.max(w, h) * 0.65, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;
  }
}

function drawOverlay() {
  // Melt-meter similar to concept screenshot
  ctx.fillStyle = "rgba(20, 24, 32, 0.85)";
  ctx.fillRect(20, 18, 420, 84);
  ctx.strokeStyle = "#8adfff";
  ctx.strokeRect(20, 18, 420, 84);
  ctx.fillStyle = "#f0fbff";
  ctx.font = "bold 42px Trebuchet MS";
  ctx.fillText("MELT-METER", 34, 58);

  const meterW = 300;
  const ratio = player.health / player.maxHealth;
  ctx.fillStyle = "#12212f";
  ctx.fillRect(112, 66, meterW, 22);
  const meter = ctx.createLinearGradient(112, 66, 412, 66);
  meter.addColorStop(0, "#6addff");
  meter.addColorStop(1, "#d6ffff");
  ctx.fillStyle = meter;
  ctx.fillRect(112, 66, meterW * ratio, 22);
  ctx.strokeStyle = "#9defff";
  ctx.strokeRect(112, 66, meterW, 22);

  // portrait
  ctx.fillStyle = "rgba(24, 34, 48, 0.86)";
  ctx.fillRect(460, 18, 84, 84);
  ctx.strokeStyle = "#8adfff";
  ctx.strokeRect(460, 18, 84, 84);
  ctx.fillStyle = player.currentCharacter.color;
  if (player.evolutionStage === "Cube") {
    ctx.fillRect(484, 40, 36, 36);
  } else {
    ctx.fillRect(494, 36, 18, 16);
    ctx.fillRect(488, 52, 30, 24);
  }

  ctx.fillStyle = "#ecfbff";
  ctx.font = "bold 28px Trebuchet MS";
  ctx.fillText(player.currentCharacter.name.split(" ")[0], 560, 52);
  ctx.font = "bold 18px Trebuchet MS";
  ctx.fillText(`${player.evolutionStage} Form`, 560, 84);

  // stage text bar
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fillRect(0, HEIGHT - 58, WIDTH, 58);
  ctx.fillStyle = "#ffffff";
  ctx.font = "italic 40px Trebuchet MS";
  ctx.fillText("VOLCANO CORE - STAGE 3", 26, HEIGHT - 16);

  // labels
  ctx.font = "bold 38px Trebuchet MS";
  ctx.strokeStyle = "#000";
  ctx.lineWidth = 6;
  strokeLabel("Lava Geyser", 70, 272);
  strokeLabel("Lava Mountains", 590, 222);
  strokeLabel("Cooling Chamber", 974, 210);
  strokeLabel("Lava Creek", 725, 612);
  ctx.lineWidth = 1;
}

function strokeLabel(text, x, y) {
  ctx.strokeText(text, x, y);
  ctx.fillStyle = "#fff";
  ctx.fillText(text, x, y);
}

function drawEndCard() {
  if (gameState === "running") return;

  ctx.fillStyle = "rgba(10, 10, 20, 0.7)";
  ctx.fillRect(320, 258, 640, 210);
  ctx.strokeStyle = "#d4f7ff";
  ctx.lineWidth = 3;
  ctx.strokeRect(320, 258, 640, 210);

  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.font = "bold 46px Trebuchet MS";
  if (gameState === "won") {
    ctx.fillText("Cooling Chamber Reached!", WIDTH / 2, 338);
  } else {
    ctx.fillText("You Melted!", WIDTH / 2, 338);
  }
  ctx.font = "28px Trebuchet MS";
  ctx.fillText("Press Restart Stage to try again", WIDTH / 2, 392);
  ctx.textAlign = "left";
  ctx.lineWidth = 1;
}

function render() {
  drawBackdrop();
  drawWorld();
  drawPlayer();
  drawOverlay();
  drawEndCard();
}

function tick() {
  frame += 1;
  applyMovement();
  render();
  requestAnimationFrame(tick);
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "a" || event.key === "ArrowLeft") input.left = true;
  if (key === "d" || event.key === "ArrowRight") input.right = true;
  if (key === "w" || key === " " || event.key === "ArrowUp") player.jumpBuffer = true;
  if (event.key === "Shift") activatePower();
});

window.addEventListener("keyup", (event) => {
  const key = event.key.toLowerCase();
  if (key === "a" || event.key === "ArrowLeft") input.left = false;
  if (key === "d" || event.key === "ArrowRight") input.right = false;
});

characterSelect.addEventListener("change", () => chooseCharacter(characterSelect.value));
restartButton.addEventListener("click", () => chooseCharacter(characterSelect.value));

populateCharacters();
chooseCharacter(characters[0].id);
tick();
