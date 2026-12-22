class_name Eel
## The eel's strip: joints that follow the head, and the triangles over them.

const JOINTS := 16
const GAP := 11.0
const MOST_BEND := 0.30

static var order := PackedInt32Array()
static var skin := PackedVector2Array()


static func prepare() -> void:
	if order:
		return
	for i in JOINTS:
		skin.append(Vector2(float(i) / (JOINTS - 1), 0.0))
		skin.append(Vector2(float(i) / (JOINTS - 1), 1.0))
		if i > 0:
			var n := i * 2
			order.append_array([n - 2, n - 1, n, n - 1, n + 1, n])


static func start(at: Vector2, heading: float) -> PackedVector2Array:
	var chain := PackedVector2Array()
	for i in JOINTS:
		chain.append(at - Vector2.from_angle(heading) * GAP * i)
	return chain


static func follow(chain: PackedVector2Array, head: Vector2, gap: float) -> void:
	chain[0] = head
	var before := 0.0
	for i in range(1, chain.size()):
		var back := (chain[i] - chain[i - 1]).angle()
		# never bends so sharply that its skin would fold
		if i > 1:
			back = before + clampf(angle_difference(before, back), -MOST_BEND, MOST_BEND)
		chain[i] = chain[i - 1] + Vector2.from_angle(back) * gap
		before = back


static func paint(item: RID, chain: PackedVector2Array, wide: float, info: Color) -> void:
	prepare()
	var points := PackedVector2Array()
	points.resize(JOINTS * 2)
	for i in JOINTS:
		var way := chain[maxi(i - 1, 0)] - chain[mini(i + 1, JOINTS - 1)]
		var side := way.normalized().orthogonal() * wide
		points[i * 2] = chain[i] + side
		points[i * 2 + 1] = chain[i] - side
	RenderingServer.canvas_item_add_triangle_array(item, order, points, PackedColorArray([info]), skin)
