class_name News
extends RefCounted
## The big words for what has just happened, and a small line under them. What to do about it is not said here: that is
## the voice's (Advice), so the two never speak at once.


## Two lines, or nothing.
static func of(e: Dictionary, world: World, me: int, shared: bool) -> Array[String]:
	var i := world.player(me)
	match e.what:
		"day":
			if world.way > 1 and world.night == 1:
				return ["STOP %d: %s" % [world.stop(), Roads.NAMES[world.start]], Words.arrived(world)]
			if shared and i:
				return ["YOU: %s" % Jobs.NAMES[i.job], Jobs.told(world, me)]
			if world.night == 1:
				return ["KEEP THE LIGHTS ON", "BRING PETROL TO THE GENERATOR BEFORE NIGHT"]
			return ["DAY %d" % world.night, "%d COME TONIGHT, FROM %s" % [world.total, Words.from_where(world)]]
		"dusk": return ["TONIGHT: %s" % Words.kind(world), " ".join(Words.plan(world))]
		"night": return ["NIGHT %d: %s" % [world.night, Words.kind(world)], Words.night(world)]
		"strike":
			if e.on:
				return ["LIGHTS OUT", "LIGHTNING STOPPED THE GENERATOR"]
		"dawn": return ["DAWN", Words.dawn(world)]
		"bus": return ["THE GENERATOR IS FINISHED", "RUN FOR THE BUS: SOUTH, DOWN THE AVENUE"]
		"low": return ["THE LIGHT IS GOING", "%s OF PETROL LEFT" % Words.seconds(world.fuel)]
		"dry": return ["LIGHTS OUT", "NOW THEY HEAR YOUR STEPS, AND THEY RUN"]
		"power":
			if e.on:
				return ["LIGHT", "THEY SLOW DOWN AGAIN"]
			return ["LIGHTS OUT", "THEY BROKE THE GENERATOR"]
		"surge": return ["", ["", "MORE OF THEM", "THEY KEEP COMING", "THE LAST WAVE"][e.number]]
		"boomed":
			if e.kills >= 6:
				return ["%d AT ONCE" % e.kills, ""]
		"joined":
			if e.who != me and i:
				return ["%s JOINED" % Team.called(e.who as int), "YOU: %s. %s" % [Jobs.NAMES[i.job], Jobs.told(world, me)] if world.phase == World.DAY else ""]
		"left": return ["%s LEFT" % Team.called(e.who as int), ""]
		"down":
			if e.who != me:
				return ["%s IS DOWN" % Team.called(e.who as int), "GET THERE AND HOLD E"]
		"up":
			if e.by < 4 and e.by >= 0:
				return ["BACK ON YOUR FEET" if e.who == me else "%s IS BACK UP" % Team.called(e.who as int), ""]
		"died":
			if e.who != me:
				return ["%s BLED OUT" % Team.called(e.who as int), "BACK AT DAWN, IF YOU HOLD"]
		"no":
			if e.get("who", me) == me and i:
				if world.phase == World.DAY and i.pos.distance_to(e.at as Vector2) > World.REACH:
					return ["", "TOO FAR AWAY TO BUILD: GO NEARER"]
				if world.planks <= 0:
					return ["", "NO PLANKS LEFT: LOOK FOR CRATES WITH WOOD"]
	return []
