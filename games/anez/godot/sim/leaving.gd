class_name Leaving
extends RefCounted
## Those led away by a howling car: the way out of town from everywhere, and who has got there.

var way: Flow
var _nobody := PackedInt32Array()


## Worked out once, at dusk, over the barricades: they trample those.
func begin(world: World) -> void:
	way = Flow.new(Block.grid(), world.flow)
	_nobody.resize(Block.W * Block.H)
	var targets := PackedInt32Array()
	for g in 5:
		targets.append_array([Block.cell_of(Block.GATES[g].get_center()), 0])
	way.begin(targets)
	way.work(1 << 20, Block.grid(), _nobody)


## Takes those off the street who have reached an entrance.
func step(world: World) -> void:
	var h := world.horde
	for i in range(h.count - 1, -1, -1):
		if h.led[i] and way.dist[Block.cell_of(Vector2(h.x[i], h.z[i]))] < 32:
			h.remove(i)
			world.led += 1
			world.all_led += 1
