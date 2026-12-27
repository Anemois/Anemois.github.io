class_name Reef
## The buds that pearls grow into. One row here is all a new one needs: the arm and step give its place, its
## price and its parent (kind: the species its arm belongs to, drawn beside it; the step before it; the first step of every arm grows from the centre).
## What a bud does is asked for by its id: pool.has("undertow").

const CENTRE := -1
const ARMS: Array[String] = ["By hand", "The creatures", "The water"]

const NODES: Array[Dictionary] = [
	{"id": "moonpull", "arm": CENTRE, "step": 0, "cost": 1, "name": "Moonpull",
		"about": "Everything in the water gives three times as much light."},
	{"id": "undertow", "arm": 0, "step": 1, "cost": 1, "kind": 1, "name": "Undertow",
		"about": "A ring widens your catch. Every mote makes the Frills cheaper, but the Glims go hungry."},
	{"id": "afterglow", "arm": 0, "step": 2, "cost": 2, "name": "Afterglow",
		"about": "A catch makes all creatures shine: nearly double light, 7 seconds for every mote in it."},
	{"id": "buoy", "arm": 0, "step": 3, "cost": 3, "name": "Buoy",
		"about": "A floating lantern gathers motes, also while you are away. Touch it: they pay four times as much."},
	{"id": "budding", "arm": 1, "step": 1, "cost": 1, "kind": 0, "name": "Budding",
		"about": "The kind you have most of comes in litters: the more there are, the more hatch at once."},
	{"id": "swarm", "arm": 1, "step": 2, "cost": 2, "name": "Swarm",
		"about": "The biggest kind and the newest take turns: a minute of 3 times the light at half the price."},
	{"id": "shells", "arm": 1, "step": 3, "cost": 3, "name": "Old shells",
		"about": "Species that molted in the last tide come back in their old shells and give twice as much."},
	{"id": "openfloor", "arm": 2, "step": 1, "cost": 1, "kind": 2, "name": "Open floor",
		"about": "The tide begins in the Kelp: Jellies give 8 times the light and fill the Pool from below."},
	{"id": "loose", "arm": 2, "step": 2, "cost": 2, "name": "Loose wonders",
		"about": "Eddy, shoal and sparks work at every depth at once. The shoal brings four times as much."},
	{"id": "guest", "arm": 2, "step": 3, "cost": 3, "name": "The Guest",
		"about": "The huge one from the Dark comes up to you. Sweep the lantern along it and wake its lights."},
]


static func find(id: String) -> Dictionary:
	for node in NODES:
		if node.id == id:
			return node
	return {}


## The bud this one grows from; "" for the centre.
static func parent(id: String) -> String:
	var node := find(id)
	if node.is_empty() or node.arm == CENTRE:
		return ""
	for other in NODES:
		if other.step == node.step - 1 and (other.arm == node.arm or other.arm == CENTRE):
			return other.id
	return ""


static func children(id: String) -> Array[String]:
	var found: Array[String] = []
	for node in NODES:
		if parent(node.id) == id:
			found.append(node.id)
	return found
