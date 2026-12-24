class_name Wick
extends RefCounted
# How much flame the wick can still carry. A flame that lies alone burns it down, piece by piece, and no bowl fills the
# flame past what is left of it. Hands mend it: a friend's most of all. It is carried from room to room and down the stairs.

# what one piece is worth, and what is never lost
const PIECE := 10.0
const LEAST := 35.0
# seconds of guttering until the first piece goes, and between two
const FIRST := 0.6
const EVERY := 0.8
# what a pass gives back when the flame longed for it, a kill with the flame in the hand or by its throw, and the stairs
const PASS := 30.0
const KILL := 2.5
const STAIRS := 20.0


# Does it lie where something living is about to breathe on it? Stone does not breathe.
static func bare(world: World) -> bool:
	if not Loose.open(world):
		return false
	var room := world.dungeon.room_at(world.flame.pos)
	return world.foes.any(func(foe: Foe) -> bool: return foe.hp > 0 and foe.awake and foe.kind != "warden" and (room != null and foe.room == room.id or foe.pos.distance_to(world.flame.pos) < Loose.SCENT))


# While it lies. was: how long it had lain a step ago.
static func smoulder(world: World, was: float) -> void:
	var since := Loose.ALONE + FIRST
	if world.flame.loose >= since and floori((world.flame.loose - since) / EVERY) > floori((was - since) / EVERY) and bare(world):
		blacken(world, PIECE)


# why: "floor", or "hands" that keep it from a friend
static func blacken(world: World, amount: float, why := "floor") -> void:
	var flame := world.flame
	var lost := minf(amount, flame.wick - LEAST)
	if world.mirror or lost <= 0.0:
		return
	flame.wick -= lost
	flame.fuel = minf(flame.fuel, flame.wick)
	world.emit("char", flame.pos, {"n": lost, "why": why})


# why: "pass", "kill" or "stairs"
static func mend(world: World, amount: float, why: String) -> void:
	var flame := world.flame
	var more := minf(amount, Flame.FULL - flame.wick)
	if world.mirror or more <= 0.0:
		return
	flame.wick += more
	world.emit("regrow", flame.pos, {"n": more, "why": why})


# Something fell. Only a flame in a hand, or one that was thrown at it, grows by it.
static func fed(world: World) -> void:
	if world.flame.burning and (world.flame.state in [Flame.HELD, Flame.ORBIT] or world.by_fire and world.flame.poise < 1):
		mend(world, KILL, "kill")
