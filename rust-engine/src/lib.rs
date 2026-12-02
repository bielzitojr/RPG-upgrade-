use serde::{Deserialize, Serialize};
use wasm_bindgen::prelude::*;

pub const ALTAR_POS: (f32, f32) = (-13.0, 10.0);
pub const ALTAR_RADIUS: f32 = 3.6;
pub const ZONE2_UNLOCK_COST: u32 = 160;
pub const RETURN_SKILL_COOLDOWN: f32 = 6.0;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub enum ZoneId {
    Parte1Clareira = 1,
    Parte2Ruinas = 2,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub enum CharacterId {
    Biel,
    Ariana,
    Ely,
    Martins,
    Francis,
    Anchie,
    Baldur,
    Harley,
    Sandra,
    Taiga,
    Teka,
    Theo,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub enum Species {
    Humana,
    Vampira,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub enum AttackStyle {
    Distancia,
    CorpoACorpo,
}

impl CharacterId {
    pub fn species(self) -> Species {
        match self {
            CharacterId::Ely => Species::Vampira,
            CharacterId::Biel
            | CharacterId::Ariana
            | CharacterId::Martins
            | CharacterId::Francis
            | CharacterId::Anchie
            | CharacterId::Baldur
            | CharacterId::Harley
            | CharacterId::Sandra
            | CharacterId::Taiga
            | CharacterId::Teka
            | CharacterId::Theo => Species::Humana,
        }
    }

    pub fn attack_style(self) -> AttackStyle {
        match self {
            CharacterId::Biel
            | CharacterId::Ariana
            | CharacterId::Anchie
            | CharacterId::Sandra
            | CharacterId::Theo => AttackStyle::Distancia,
            CharacterId::Ely
            | CharacterId::Martins
            | CharacterId::Francis
            | CharacterId::Baldur
            | CharacterId::Harley
            | CharacterId::Taiga
            | CharacterId::Teka => AttackStyle::CorpoACorpo,
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub enum EnemyKind {
    SlimeMusgo,
    GolemBroto,
    TitaClareira,
    EspectroAmetista,
    GuardiaoObsidiana,
    SenhorObsidiana,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub enum DropKind {
    EssenciaVerde,
    LascaQuartzo,
    CristalEtereo,
    NucleoArcano,
}

impl DropKind {
    pub fn value_gold(self) -> u32 {
        match self {
            DropKind::EssenciaVerde => 5,
            DropKind::LascaQuartzo => 10,
            DropKind::CristalEtereo => 22,
            DropKind::NucleoArcano => 45,
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub enum UpgradeKind {
    PoderArcano,
    Cadencia,
    Agilidade,
    Mochila,
    Vitalidade,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Upgrades {
    pub poder_arcano: u32,
    pub cadencia: u32,
    pub agilidade: u32,
    pub mochila: u32,
    pub vitalidade: u32,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct PlayerState {
    pub character: CharacterId,
    pub x: f32,
    pub z: f32,
    pub yaw: f32,
    pub hp: f32,
    pub max_hp: f32,
    pub speed: f32,
    pub damage: f32,
    pub fire_rate: f32,
    pub max_carry: usize,
    pub attack_cooldown: f32,
    pub cast_anim_timer: f32,
    pub hurt_flash: f32,
    pub return_cooldown: f32,
    pub gold: u32,
    pub carried_drops: Vec<DropKind>,
    pub upgrades: Upgrades,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct ProjectileOrb {
    pub id: u32,
    pub is_dream: bool,
    pub x: f32,
    pub y: f32,
    pub z: f32,
    pub vx: f32,
    pub vz: f32,
    pub damage: f32,
    pub ttl: f32,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Enemy {
    pub id: u32,
    pub kind: EnemyKind,
    pub is_boss: bool,
    pub zone: ZoneId,
    pub x: f32,
    pub z: f32,
    pub yaw: f32,
    pub hp: f32,
    pub max_hp: f32,
    pub speed: f32,
    pub radius: f32,
    pub contact_damage: f32,
    pub attack_timer: f32,
    pub hit_flash: f32,
    pub home_x: f32,
    pub home_z: f32,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct GroundDrop {
    pub id: u32,
    pub kind: DropKind,
    pub x: f32,
    pub z: f32,
    pub age: f32,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub enum GameEvent {
    BasicAttack { character: CharacterId, x: f32, z: f32, yaw: f32 },
    EnemyHit { x: f32, z: f32 },
    EnemyDefeated { x: f32, z: f32, kind: EnemyKind, is_boss: bool },
    DropCollected { kind: DropKind },
    DropsSold { count: usize, gold_earned: u32 },
    UpgradePurchased { kind: UpgradeKind },
    ReturnUsed { from_x: f32, from_z: f32, to_x: f32, to_z: f32 },
    Zone2Unlocked,
    PlayerHurt,
    PlayerRespawned,
}

#[wasm_bindgen]
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct GameWorld {
    player: PlayerState,
    orbs: Vec<ProjectileOrb>,
    enemies: Vec<Enemy>,
    drops: Vec<GroundDrop>,
    zone1_boss_defeated: bool,
    zone2_boss_defeated: bool,
    zone2_unlocked: bool,
    total_kills: u32,
    total_gold_earned: u32,
    next_id: u32,
    spawn_timer_z1: f32,
    spawn_timer_z2: f32,
    boss_timer_z1: f32,
    boss_timer_z2: f32,
    rng_state: u32,
    events: Vec<GameEvent>,
}

#[wasm_bindgen]
impl GameWorld {
    #[wasm_bindgen(constructor)]
    pub fn new(character: CharacterId) -> GameWorld {
        let (hp, speed, damage, fire_rate) = match character {
            CharacterId::Biel => (100.0, 6.6, 22.0, 2.3),
            CharacterId::Ariana => (95.0, 6.8, 23.0, 2.15),
            CharacterId::Ely => (105.0, 7.1, 25.0, 2.6),
            CharacterId::Martins => (120.0, 6.7, 28.0, 2.5),
            CharacterId::Francis => (135.0, 6.3, 36.0, 1.65),
            CharacterId::Anchie => (96.0, 7.0, 22.0, 2.45),
            CharacterId::Baldur => (145.0, 6.2, 34.0, 1.75),
            CharacterId::Harley => (112.0, 7.0, 27.0, 2.55),
            CharacterId::Sandra => (98.0, 6.7, 24.0, 2.2),
            CharacterId::Taiga => (118.0, 7.2, 26.0, 2.65),
            CharacterId::Teka => (100.0, 7.35, 23.0, 2.85),
            CharacterId::Theo => (102.0, 6.75, 24.0, 2.25),
        };

        let mut world = GameWorld {
            player: PlayerState {
                character,
                x: -10.0,
                z: 10.0,
                yaw: 0.0,
                hp,
                max_hp: hp,
                speed,
                damage,
                fire_rate,
                max_carry: 5,
                attack_cooldown: 0.0,
                cast_anim_timer: 0.0,
                hurt_flash: 0.0,
                return_cooldown: 0.0,
                gold: 0,
                carried_drops: Vec::new(),
                upgrades: Upgrades {
                    poder_arcano: 0,
                    cadencia: 0,
                    agilidade: 0,
                    mochila: 0,
                    vitalidade: 0,
                },
            },
            orbs: Vec::new(),
            enemies: Vec::new(),
            drops: Vec::new(),
            zone1_boss_defeated: false,
            zone2_boss_defeated: false,
            zone2_unlocked: false,
            total_kills: 0,
            total_gold_earned: 0,
            next_id: 1,
            spawn_timer_z1: 0.0,
            spawn_timer_z2: 0.0,
            boss_timer_z1: 0.0,
            boss_timer_z2: 0.0,
            rng_state: 0x5EED_B1E1,
            events: Vec::new(),
        };

        for _ in 0..6 {
            world.spawn_enemy(ZoneId::Parte1Clareira);
        }
        world.spawn_boss(ZoneId::Parte1Clareira);
        for _ in 0..6 {
            world.spawn_enemy(ZoneId::Parte2Ruinas);
        }
        world.spawn_boss(ZoneId::Parte2Ruinas);
        world
    }

    fn next_rand(&mut self) -> f32 {
        let mut x = self.rng_state;
        x ^= x << 13;
        x ^= x >> 17;
        x ^= x << 5;
        self.rng_state = x;
        (x as f32) / (u32::MAX as f32)
    }

    fn alloc_id(&mut self) -> u32 {
        let id = self.next_id;
        self.next_id += 1;
        id
    }

    pub fn perform_basic_attack(&mut self, dir_x: f32, dir_z: f32) -> bool {
        if self.player.attack_cooldown > 0.0 {
            return false;
        }
        let len = (dir_x * dir_x + dir_z * dir_z).sqrt();
        if len < 0.001 {
            return false;
        }
        let nx = dir_x / len;
        let nz = dir_z / len;
        let yaw = nx.atan2(nz);
        self.player.yaw = yaw;
        self.player.attack_cooldown = 1.0 / self.player.fire_rate;
        self.player.cast_anim_timer = 0.22;

        match self.player.character.attack_style() {
            AttackStyle::Distancia => {
                let id = self.alloc_id();
                let is_dream = self.player.character == CharacterId::Ariana;
                let orb_speed = if is_dream { 17.5 } else { 19.5 };
                self.orbs.push(ProjectileOrb {
                    id,
                    is_dream,
                    x: self.player.x + nx * 0.9,
                    y: 1.15,
                    z: self.player.z + nz * 0.9,
                    vx: nx * orb_speed,
                    vz: nz * orb_speed,
                    damage: self.player.damage,
                    ttl: if is_dream { 1.9 } else { 1.75 },
                });
            }
            AttackStyle::CorpoACorpo => {
                let is_francis = self.player.character == CharacterId::Francis;
                let is_baldur = self.player.character == CharacterId::Baldur;
                let is_martins = self.player.character == CharacterId::Martins;
                let reach = if is_francis {
                    3.55
                } else if is_baldur {
                    3.35
                } else if is_martins {
                    3.05
                } else {
                    3.15
                };
                let knockback = if is_francis {
                    1.35
                } else if is_baldur {
                    1.25
                } else if is_martins {
                    1.05
                } else {
                    0.45
                };
                let min_dot = if is_francis {
                    -0.05
                } else if is_baldur {
                    0.05
                } else {
                    0.15
                };
                let mut hits = 0;
                for enemy in &mut self.enemies {
                    let dx = enemy.x - self.player.x;
                    let dz = enemy.z - self.player.z;
                    let dist = (dx * dx + dz * dz).sqrt();
                    if dist <= reach + enemy.radius {
                        let dot = if dist > 0.01 {
                            (dx / dist) * nx + (dz / dist) * nz
                        } else {
                            1.0
                        };
                        if dot >= min_dot {
                            enemy.hp -= self.player.damage;
                            enemy.hit_flash = 1.0;
                            let kb_scale = if enemy.is_boss { 0.35 } else { 1.0 };
                            enemy.x += nx * knockback * kb_scale;
                            enemy.z += nz * knockback * kb_scale;
                            hits += 1;
                            self.events.push(GameEvent::EnemyHit {
                                x: enemy.x,
                                z: enemy.z,
                            });
                        }
                    }
                }
                if self.player.character == CharacterId::Ely && hits > 0 {
                    self.player.hp = (self.player.hp + (hits as f32) * 3.0).min(self.player.max_hp);
                }
            }
        }

        self.events.push(GameEvent::BasicAttack {
            character: self.player.character,
            x: self.player.x,
            z: self.player.z,
            yaw,
        });
        true
    }

    pub fn use_return_skill(&mut self) -> bool {
        if self.player.return_cooldown > 0.0 {
            return false;
        }
        let from_x = self.player.x;
        let from_z = self.player.z;
        let to_x = ALTAR_POS.0 + 2.4;
        let to_z = ALTAR_POS.1;
        self.player.x = to_x;
        self.player.z = to_z;
        self.player.return_cooldown = RETURN_SKILL_COOLDOWN;
        self.events.push(GameEvent::ReturnUsed {
            from_x,
            from_z,
            to_x,
            to_z,
        });
        true
    }

    pub fn upgrade_cost(&self, kind: UpgradeKind) -> u32 {
        let level = match kind {
            UpgradeKind::PoderArcano => self.player.upgrades.poder_arcano,
            UpgradeKind::Cadencia => self.player.upgrades.cadencia,
            UpgradeKind::Agilidade => self.player.upgrades.agilidade,
            UpgradeKind::Mochila => self.player.upgrades.mochila,
            UpgradeKind::Vitalidade => self.player.upgrades.vitalidade,
        };
        let base = match kind {
            UpgradeKind::PoderArcano => 35.0,
            UpgradeKind::Cadencia => 40.0,
            UpgradeKind::Agilidade => 30.0,
            UpgradeKind::Mochila => 35.0,
            UpgradeKind::Vitalidade => 35.0,
        };
        (base * 1.75_f32.powi(level as i32)).round() as u32
    }

    pub fn buy_upgrade(&mut self, kind: UpgradeKind) -> bool {
        let cost = self.upgrade_cost(kind);
        if self.player.gold < cost {
            return false;
        }
        self.player.gold -= cost;
        match kind {
            UpgradeKind::PoderArcano => {
                self.player.upgrades.poder_arcano += 1;
                self.player.damage += 5.0 + (self.player.upgrades.poder_arcano as f32 * 0.8).floor();
            }
            UpgradeKind::Cadencia => {
                self.player.upgrades.cadencia += 1;
                self.player.fire_rate += 0.25;
            }
            UpgradeKind::Agilidade => {
                self.player.upgrades.agilidade += 1;
                self.player.speed += 0.45;
            }
            UpgradeKind::Mochila => {
                self.player.upgrades.mochila += 1;
                self.player.max_carry += 2;
            }
            UpgradeKind::Vitalidade => {
                self.player.upgrades.vitalidade += 1;
                self.player.max_hp += 20.0;
                self.player.hp = (self.player.hp + 20.0).min(self.player.max_hp);
            }
        }
        self.events.push(GameEvent::UpgradePurchased { kind });
        true
    }

    pub fn unlock_zone2(&mut self) -> bool {
        if self.zone2_unlocked || !self.zone1_boss_defeated || self.player.gold < ZONE2_UNLOCK_COST {
            return false;
        }
        self.player.gold -= ZONE2_UNLOCK_COST;
        self.zone2_unlocked = true;
        self.events.push(GameEvent::Zone2Unlocked);
        true
    }

    pub fn tick(&mut self, dt_raw: f32, move_x: f32, move_z: f32) {
        let dt = dt_raw.min(0.05).max(0.0);
        self.events.clear();

        if self.player.attack_cooldown > 0.0 {
            self.player.attack_cooldown = (self.player.attack_cooldown - dt).max(0.0);
        }
        if self.player.cast_anim_timer > 0.0 {
            self.player.cast_anim_timer = (self.player.cast_anim_timer - dt).max(0.0);
        }
        if self.player.hurt_flash > 0.0 {
            self.player.hurt_flash = (self.player.hurt_flash - dt * 3.0).max(0.0);
        }
        if self.player.return_cooldown > 0.0 {
            self.player.return_cooldown = (self.player.return_cooldown - dt).max(0.0);
        }

        let move_len = (move_x * move_x + move_z * move_z).sqrt();
        if move_len > 0.001 {
            let nx = move_x / move_len;
            let nz = move_z / move_len;
            let (clamped_x, clamped_z) = self.constrain_position(
                self.player.x + nx * self.player.speed * dt,
                self.player.z + nz * self.player.speed * dt,
            );
            self.player.x = clamped_x;
            self.player.z = clamped_z;
            if self.player.cast_anim_timer <= 0.0 {
                self.player.yaw = nx.atan2(nz);
            }
        }

        let dist_altar = ((self.player.x - ALTAR_POS.0).powi(2) + (self.player.z - ALTAR_POS.1).powi(2)).sqrt();
        if dist_altar <= ALTAR_RADIUS {
            self.player.hp = (self.player.hp + 28.0 * dt).min(self.player.max_hp);
            if !self.player.carried_drops.is_empty() {
                let count = self.player.carried_drops.len();
                let earned: u32 = self.player.carried_drops.drain(..).map(|d| d.value_gold()).sum();
                self.player.gold += earned;
                self.total_gold_earned += earned;
                self.events.push(GameEvent::DropsSold { count, gold_earned: earned });
            }
        } else {
            let passive_regen = 0.6 + self.player.upgrades.vitalidade as f32 * 0.35;
            self.player.hp = (self.player.hp + passive_regen * dt).min(self.player.max_hp);
        }

        let mut remaining_orbs = Vec::with_capacity(self.orbs.len());
        for mut orb in self.orbs.drain(..) {
            orb.x += orb.vx * dt;
            orb.z += orb.vz * dt;
            orb.ttl -= dt;
            if orb.ttl <= 0.0 {
                continue;
            }
            let extra_r = if orb.is_dream { 0.62 } else { 0.48 };
            let mut hit_idx = None;
            for (idx, enemy) in self.enemies.iter().enumerate() {
                let dx = enemy.x - orb.x;
                let dz = enemy.z - orb.z;
                let hit_r = enemy.radius + extra_r;
                if dx * dx + dz * dz <= hit_r * hit_r {
                    hit_idx = Some(idx);
                    break;
                }
            }
            if let Some(idx) = hit_idx {
                self.enemies[idx].hp -= orb.damage;
                self.enemies[idx].hit_flash = 1.0;
                let len = (orb.vx * orb.vx + orb.vz * orb.vz).sqrt().max(0.01);
                let kb = if self.enemies[idx].is_boss { 0.14 } else { 0.45 };
                self.enemies[idx].x += (orb.vx / len) * kb;
                self.enemies[idx].z += (orb.vz / len) * kb;
                self.events.push(GameEvent::EnemyHit {
                    x: self.enemies[idx].x,
                    z: self.enemies[idx].z,
                });
            } else {
                remaining_orbs.push(orb);
            }
        }
        self.orbs = remaining_orbs;

        let mut alive_enemies = Vec::with_capacity(self.enemies.len());
        let mut killed = Vec::new();
        for enemy in self.enemies.drain(..) {
            if enemy.hp <= 0.0 {
                killed.push(enemy);
            } else {
                alive_enemies.push(enemy);
            }
        }
        self.enemies = alive_enemies;

        for enemy in killed {
            self.total_kills += 1;
            match enemy.kind {
                EnemyKind::TitaClareira => {
                    self.zone1_boss_defeated = true;
                    let loot = [
                        DropKind::LascaQuartzo,
                        DropKind::LascaQuartzo,
                        DropKind::LascaQuartzo,
                        DropKind::CristalEtereo,
                    ];
                    for (i, kind) in loot.iter().enumerate() {
                        let ang = (i as f32 / loot.len() as f32) * std::f32::consts::TAU;
                        let drop_id = self.alloc_id();
                        self.drops.push(GroundDrop {
                            id: drop_id,
                            kind: *kind,
                            x: enemy.x + ang.cos() * 1.1,
                            z: enemy.z + ang.sin() * 1.1,
                            age: 0.0,
                        });
                    }
                }
                EnemyKind::SenhorObsidiana => {
                    self.zone2_boss_defeated = true;
                    for i in 0..4 {
                        let ang = (i as f32 / 4.0) * std::f32::consts::TAU;
                        let drop_id = self.alloc_id();
                        self.drops.push(GroundDrop {
                            id: drop_id,
                            kind: DropKind::NucleoArcano,
                            x: enemy.x + ang.cos() * 1.2,
                            z: enemy.z + ang.sin() * 1.2,
                            age: 0.0,
                        });
                    }
                }
                _ => {
                    let drop_kind = match enemy.kind {
                        EnemyKind::SlimeMusgo => DropKind::EssenciaVerde,
                        EnemyKind::GolemBroto => DropKind::LascaQuartzo,
                        EnemyKind::EspectroAmetista => DropKind::CristalEtereo,
                        _ => DropKind::NucleoArcano,
                    };
                    let drop_id = self.alloc_id();
                    self.drops.push(GroundDrop {
                        id: drop_id,
                        kind: drop_kind,
                        x: enemy.x,
                        z: enemy.z,
                        age: 0.0,
                    });
                }
            }
            self.events.push(GameEvent::EnemyDefeated {
                x: enemy.x,
                z: enemy.z,
                kind: enemy.kind,
                is_boss: enemy.is_boss,
            });
        }

        for enemy in &mut self.enemies {
            enemy.hit_flash = (enemy.hit_flash - dt * 4.5).max(0.0);
            enemy.attack_timer = (enemy.attack_timer - dt).max(0.0);

            let can_chase = match enemy.zone {
                ZoneId::Parte1Clareira => dist_altar > ALTAR_RADIUS + 2.5,
                ZoneId::Parte2Ruinas => self.player.z < -24.0,
            };

            let dx = self.player.x - enemy.x;
            let dz = self.player.z - enemy.z;
            let dist_p = (dx * dx + dz * dz).sqrt();

            let (tx, tz) = if can_chase && dist_p < 16.0 {
                (self.player.x, self.player.z)
            } else {
                (enemy.home_x, enemy.home_z)
            };

            let tdx = tx - enemy.x;
            let tdz = tz - enemy.z;
            let tdist = (tdx * tdx + tdz * tdz).sqrt();
            if tdist > 0.45 {
                let vx = tdx / tdist;
                let vz = tdz / tdist;
                enemy.x += vx * enemy.speed * dt;
                enemy.z += vz * enemy.speed * dt;
                enemy.yaw = vx.atan2(vz);
            }

            match enemy.zone {
                ZoneId::Parte1Clareira => {
                    enemy.x = enemy.x.clamp(-21.0, 21.0);
                    enemy.z = enemy.z.clamp(-19.5, 19.5);
                }
                ZoneId::Parte2Ruinas => {
                    enemy.x = enemy.x.clamp(-23.0, 23.0);
                    enemy.z = enemy.z.clamp(-69.0, -30.0);
                }
            }

            if dist_p <= enemy.radius + 0.65 && enemy.attack_timer <= 0.0 {
                enemy.attack_timer = 0.85;
                self.player.hp -= enemy.contact_damage;
                self.player.hurt_flash = 1.0;
                self.events.push(GameEvent::PlayerHurt);
            }
        }

        if self.player.hp <= 0.0 {
            self.player.hp = self.player.max_hp;
            self.player.x = ALTAR_POS.0 + 3.0;
            self.player.z = ALTAR_POS.1;
            let keep = self.player.carried_drops.len() / 2;
            self.player.carried_drops.truncate(keep);
            self.events.push(GameEvent::PlayerRespawned);
        }

        let mut remaining_drops = Vec::with_capacity(self.drops.len());
        for mut drop in self.drops.drain(..) {
            drop.age += dt;
            let dx = self.player.x - drop.x;
            let dz = self.player.z - drop.z;
            let dist = (dx * dx + dz * dz).sqrt();
            let has_space = self.player.carried_drops.len() < self.player.max_carry;

            if has_space && dist < 3.4 {
                let pull = (10.0 * dt).min(dist);
                if dist > 0.01 {
                    drop.x += (dx / dist) * pull;
                    drop.z += (dz / dist) * pull;
                }
            }
            if has_space && dist < 1.15 {
                self.player.carried_drops.push(drop.kind);
                self.events.push(GameEvent::DropCollected { kind: drop.kind });
            } else if drop.age < 90.0 {
                remaining_drops.push(drop);
            }
        }
        self.drops = remaining_drops;

        let z1_count = self
            .enemies
            .iter()
            .filter(|e| e.zone == ZoneId::Parte1Clareira && !e.is_boss)
            .count();
        if z1_count < 6 {
            self.spawn_timer_z1 += dt;
            if self.spawn_timer_z1 >= 4.0 {
                self.spawn_timer_z1 = 0.0;
                self.spawn_enemy(ZoneId::Parte1Clareira);
            }
        }
        if !self.enemies.iter().any(|e| e.kind == EnemyKind::TitaClareira) {
            self.boss_timer_z1 += dt;
            if self.boss_timer_z1 >= 60.0 {
                self.boss_timer_z1 = 0.0;
                self.spawn_boss(ZoneId::Parte1Clareira);
            }
        }

        let z2_count = self
            .enemies
            .iter()
            .filter(|e| e.zone == ZoneId::Parte2Ruinas && !e.is_boss)
            .count();
        if z2_count < 6 {
            self.spawn_timer_z2 += dt;
            if self.spawn_timer_z2 >= 4.8 {
                self.spawn_timer_z2 = 0.0;
                self.spawn_enemy(ZoneId::Parte2Ruinas);
            }
        }
        if !self.enemies.iter().any(|e| e.kind == EnemyKind::SenhorObsidiana) {
            self.boss_timer_z2 += dt;
            if self.boss_timer_z2 >= 75.0 {
                self.boss_timer_z2 = 0.0;
                self.spawn_boss(ZoneId::Parte2Ruinas);
            }
        }
    }

    fn constrain_position(&self, x: f32, z: f32) -> (f32, f32) {
        if !self.zone2_unlocked {
            return (x.clamp(-22.0, 22.0), z.clamp(-21.2, 20.5));
        }

        let prev_z = self.player.z;
        if prev_z < -21.2 && prev_z > -28.0 {
            if z >= -21.2 {
                return (x.clamp(-22.0, 22.0), z.clamp(-21.2, 20.5));
            }
            if z <= -28.0 {
                return (x.clamp(-24.0, 24.0), z.clamp(-70.0, -28.0));
            }
            return (x.clamp(-3.6, 3.6), z);
        }

        if prev_z >= -21.2 {
            if z < -21.2 {
                if x.abs() <= 3.6 {
                    return (x, z);
                }
                return (x.clamp(-22.0, 22.0), -21.2);
            }
            return (x.clamp(-22.0, 22.0), z.clamp(-21.2, 20.5));
        }

        if z > -28.0 {
            if x.abs() <= 3.6 {
                return (x, z);
            }
            return (x.clamp(-24.0, 24.0), -28.0);
        }
        (x.clamp(-24.0, 24.0), z.clamp(-70.0, -28.0))
    }

    fn spawn_boss(&mut self, zone: ZoneId) {
        let id = self.alloc_id();
        match zone {
            ZoneId::Parte1Clareira => {
                self.enemies.push(Enemy {
                    id,
                    kind: EnemyKind::TitaClareira,
                    is_boss: true,
                    zone,
                    x: 7.0,
                    z: -13.5,
                    yaw: 0.0,
                    hp: 680.0,
                    max_hp: 680.0,
                    speed: 2.05,
                    radius: 1.65,
                    contact_damage: 22.0,
                    attack_timer: 0.0,
                    hit_flash: 0.0,
                    home_x: 7.0,
                    home_z: -13.5,
                });
            }
            ZoneId::Parte2Ruinas => {
                self.enemies.push(Enemy {
                    id,
                    kind: EnemyKind::SenhorObsidiana,
                    is_boss: true,
                    zone,
                    x: 0.0,
                    z: -60.0,
                    yaw: 0.0,
                    hp: 1650.0,
                    max_hp: 1650.0,
                    speed: 2.35,
                    radius: 1.85,
                    contact_damage: 42.0,
                    attack_timer: 0.0,
                    hit_flash: 0.0,
                    home_x: 0.0,
                    home_z: -60.0,
                });
            }
        }
    }

    fn spawn_enemy(&mut self, zone: ZoneId) {
        let id = self.alloc_id();
        let rx = self.next_rand();
        let rz = self.next_rand();
        let rkind = self.next_rand();

        match zone {
            ZoneId::Parte1Clareira => {
                let mut x = -18.0 + rx * 36.0;
                let mut z = -17.0 + rz * 33.0;
                if ((x - ALTAR_POS.0).powi(2) + (z - ALTAR_POS.1).powi(2)).sqrt() < 9.0 {
                    x = 12.0;
                    z = -6.0;
                }
                let kind = if rkind < 0.65 {
                    EnemyKind::SlimeMusgo
                } else {
                    EnemyKind::GolemBroto
                };
                let (hp, speed, radius, dmg) = match kind {
                    EnemyKind::SlimeMusgo => (75.0, 2.3, 0.72, 9.0),
                    _ => (155.0, 1.75, 0.95, 15.0),
                };
                self.enemies.push(Enemy {
                    id,
                    kind,
                    is_boss: false,
                    zone,
                    x,
                    z,
                    yaw: 0.0,
                    hp,
                    max_hp: hp,
                    speed,
                    radius,
                    contact_damage: dmg,
                    attack_timer: 0.0,
                    hit_flash: 0.0,
                    home_x: x,
                    home_z: z,
                });
            }
            ZoneId::Parte2Ruinas => {
                let x = -20.0 + rx * 40.0;
                let z = -66.0 + rz * 34.0;
                let kind = if rkind < 0.62 {
                    EnemyKind::EspectroAmetista
                } else {
                    EnemyKind::GuardiaoObsidiana
                };
                let (hp, speed, radius, dmg) = match kind {
                    EnemyKind::EspectroAmetista => (320.0, 3.1, 0.85, 22.0),
                    _ => (580.0, 2.0, 1.15, 34.0),
                };
                self.enemies.push(Enemy {
                    id,
                    kind,
                    is_boss: false,
                    zone,
                    x,
                    z,
                    yaw: 0.0,
                    hp,
                    max_hp: hp,
                    speed,
                    radius,
                    contact_damage: dmg,
                    attack_timer: 0.0,
                    hit_flash: 0.0,
                    home_x: x,
                    home_z: z,
                });
            }
        }
    }

    pub fn snapshot(&self) -> JsValue {
        serde_wasm_bindgen::to_value(self).unwrap_or(JsValue::NULL)
    }
}
