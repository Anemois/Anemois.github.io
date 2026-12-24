class_name Words
extends RefCounted
## What the game tells the player about a night: before it, after it, and why it was lost. Plain words, no rules.

const SIDES: Array[String] = ["WEST", "NORTH", "EAST", "WEST"]


const KINDS: Array[String] = ["THE CROWD", "ONE ROAD", "RUNNERS", "STORM", "THE HERD"]


## The name of tonight's horde.
static func kind(world: World) -> String:
	return KINDS[world.kind]


## What holds it, in two short lines: eight words at most.
static func plan(world: World) -> Array[String]:
	match world.kind:
		Kinds.ROAD when _no_planks(world): return ["ALL FROM %s. CALL" % from_where(world), "THEM OFF WITH THE CARS."]
		Kinds.RUNNERS when _no_planks(world): return ["THEY SPRINT IN PACKS.", "KEEP LIGHT, SAVE SHELLS."]
		Kinds.ROAD: return ["ALL FROM %s. BUILD" % from_where(world), "BOARDS BEHIND BOARDS."]
		Kinds.RUNNERS: return ["THEY SPRINT IN PACKS.", "BOARD UP THE CROSSING."]
		Kinds.STORM: return ["LIGHTNING STOPS THE LIGHT.", "STAY BY THE GENERATOR."]
		Kinds.HERD: return ["TOO MANY TO SHOOT.", "CAR ALARMS LEAD THEM OFF."]
	if world.players.size() > 1:
		return ["ONE CALLS THEM AWAY,", "ONE BRINGS THE PETROL."]
	return ["PETROL FIRST,", "THEN BOARDS IN THEIR WAY."]


static func _no_planks(world: World) -> bool:
	return Roads.planks(world.start) == 0


## What would have held it, for whoever has just lost.
static func would_hold(world: World) -> String:
	match world.kind:
		Kinds.ROAD when _no_planks(world): return "ONE ROAD AND NO PLANKS: THE CARS CALL THEM OFF, AND THERE IS PETROL FOR ALL NIGHT."
		Kinds.RUNNERS when _no_planks(world): return "RUNNERS AND NO PLANKS: KEEP THE LIGHT ON, AND A SHELL FOR EVERY PACK."
		Kinds.ROAD: return "ONE ROAD: THREE ROWS OF BOARDS ACROSS IT, AND YOU BEHIND THEM."
		Kinds.RUNNERS: return "RUNNERS: BOARDS ALL AROUND THE CROSSING BUY YOU THE SECONDS."
		Kinds.STORM: return "A STORM: STAY AT THE GENERATOR AND HOLD E AFTER EVERY FLASH."
		Kinds.HERD: return "A HERD: SHOOT A CAR WITH A RED LIGHT. WHO COMES TO IT LEAVES TOWN."
	return ""


static func seconds(n: float) -> String:
	var whole := maxi(1, roundi(n))
	return "1 SECOND" if whole == 1 else "%d SECONDS" % whole


static func from_where(world: World) -> String:
	var names: Array[String] = []
	for g: int in world.gates():
		if not SIDES[g] in names:
			names.append(SIDES[g])
	return "EVERY SIDE" if names.size() > 2 else "THE " + " AND ".join(names)


## How far the light will last, by day and by night.
static func light(world: World) -> String:
	if world.waiting:
		return "THE DAY WAITS FOR A FRIEND, OR FOR YOUR FIRST CAN"
	var left := World.NIGHT_TIME - (world.time if world.phase == World.NIGHT else 0.0)
	if world.phase == World.NIGHT and not world.power:
		return "THE GENERATOR IS DOWN: HOLD E THERE"
	if world.fuel <= 0.0:
		return "NO PETROL. IN THE DARK THEY RUN"
	if world.fuel >= left - 0.5:
		return "LIGHT UNTIL DAWN"
	if world.phase == World.NIGHT:
		return "THE LIGHT GOES OUT %s TOO EARLY" % seconds(left - world.fuel)
	if world.fuel >= world.tank() - 1.0:
		return "TANK FULL: FETCH THE REST AT NIGHT"
	return "LIGHT FOR %d OF %d SECONDS" % [roundi(world.fuel), roundi(World.NIGHT_TIME)]


static func night(world: World) -> String:
	var stands := world.boards.size()
	return "%d COME FROM %s.  %s" % [world.total, from_where(world), "NOTHING STANDS IN THEIR WAY" if stands == 0 else ("1 BARRICADE STANDS" if stands == 1 else "%d BARRICADES STAND" % stands)]


static func dawn(world: World) -> String:
	var text := "%d KILLED%s.  " % [world.killed, ", %d LED AWAY" % world.led if world.led else ""]
	if world.dark < 1.0:
		text += "THE LIGHT HELD ALL NIGHT"
	else:
		text += "%s IN THE DARK" % seconds(world.dark)
	if world.broken:
		text += ".  %d BARRICADE%s LOST" % [world.broken, "" if world.broken == 1 else "S"]
	return text


static func cans_left(world: World) -> String:
	var n := world.cans.size()
	return "YOU HAD BURNT EVERY DROP THERE WAS." if n == 0 else ("ONE CAN WAS STILL OUT THERE." if n == 1 else "%s CANS WERE STILL OUT THERE." % ["TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN"][mini(n, 7) - 2])


## Why the block fell: two lines.
static func lost(world: World) -> Array[String]:
	var short := World.NIGHT_TIME - world.lost_at
	if world.last_run:
		return ["THE BUS WAS %s AWAY." % ("ONLY A FEW STEPS" if world.lost_at > World.BUS_COMES else seconds(World.BUS_COMES - world.lost_at)), "STAY AHEAD OF THEM, AND KEEP SOME SHELLS FOR THE LAST RUN."]
	if world.players.size() > 1 and world.players.any(func(p: Fighter) -> bool: return p.standing()):
		return ["%s WITHOUT LIGHT, AND THE BLOCK FELL." % seconds(World.DARK_SHARED), "ONE CALLS THEM AWAY, THE OTHER BRINGS PETROL."]
	if world.kind != Kinds.PLAIN and short > 0.0:
		var how := "THE BLOCK WENT DARK" if world.out_at >= 0.0 else "THEY GOT YOU"
		return ["%s %s BEFORE DAWN." % [how, seconds(World.NIGHT_TIME - (world.out_at if world.out_at >= 0.0 else world.lost_at))], would_hold(world)]
	if world.out_at >= 0.0:
		var before := seconds(World.NIGHT_TIME - world.out_at)
		if world.power:
			return ["THE LIGHT WENT OUT %s BEFORE DAWN." % before, cans_left(world)]
		return ["THEY BROKE THE GENERATOR %s BEFORE DAWN." % before, "HOLD E NEXT TO IT TO START IT AGAIN."]
	if short <= 0.0:
		return ["THE SUN WAS ALREADY UP. THE LAST OF THEM GOT YOU.", "SO CLOSE."]
	var first := "THE LIGHT WAS ON, BUT THEY GOT YOU %s BEFORE DAWN." % seconds(short)
	if world.boards.is_empty():
		return [first, "NOTHING STOOD IN THEIR WAY: BUILD WHERE THE CHEVRONS RUN." if world.broken == 0 else "THEY TORE DOWN ALL %d BARRICADES. HOLD E TO HAMMER THEM UP AGAIN." % world.broken]
	return [first, "THEY TORE DOWN %d BARRICADE%s." % [world.broken, "" if world.broken == 1 else "S"] if world.broken else "THEY FOUND A WAY AROUND YOUR BARRICADES."]


# --- how far ---

const NTH: Array[String] = ["FIRST", "SECOND", "THIRD", "FOURTH", "FIFTH", "SIXTH", "SEVENTH", "EIGHTH", "NINTH", "TENTH"]


## The furthest place somebody stood, see Book.far: short, for a line.
static func reached(far: Dictionary) -> String:
	return "STOP %d, %s" % [far.stop, _which(far.nights as int)]


## The same as a headline.
static func stood(far: Dictionary) -> String:
	return "THE %s STOP, %s" % [NTH[far.stop - 1], _which(far.nights as int)] if far.stop <= NTH.size() else reached(far)


static func _which(nights: int) -> String:
	return "THE LAST RUN" if nights >= World.NIGHTS else "NIGHT %d" % (nights + 1)


static func returned(times: int) -> String:
	return "WENT BACK %s" % ("ONCE" if times == 1 else ("TWICE" if times == 2 else "%d TIMES" % times))


## Where one has arrived.
static func arrived(world: World) -> String:
	return "%s. %s" % [Roads.gives(world.start, world.players.size()), Roads.TAKES[world.start]]
