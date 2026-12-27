class_name Banners
extends Node2D
## The large words in the middle of the picture, one at a time: who comes, who leads, who molts. Whoever is newest on the same subject
## speaks for it, what belongs to a place out of sight is dropped, and what waited too long is never said.

const WAITS := 8.0
## the least time each is there to be read, and how fast it goes when another one waits
const READ := 1.7
const GOES := 0.4

class One:
	var subject := ""
	var place := 0
	var waited := 0.0
	## how far down the screen, 0 to 1
	var down := 0.37
	var note: Fx.Note


var size := Vector2(1280, 720)
var now: One
var queue: Array[One] = []


func say(subject: String, text: String, color: Color, big: int, life: float, place: int, small := "", down := 0.37) -> void:
	var one := One.new()
	one.subject = subject
	one.place = place
	one.down = down
	one.note = Fx.Note.new()
	one.note.text = text
	one.note.small = small
	one.note.color = color
	one.note.big = big
	one.note.life = life
	for i in queue.size():
		if queue[i].subject == subject:
			queue[i] = one
			return
	queue.append(one)


func busy() -> bool:
	return now != null


## held: a title, or a number that is still growing, has the middle of the picture for itself.
func advance(delta: float, place: int, held: bool) -> void:
	for i in range(queue.size() - 1, -1, -1):
		queue[i].waited += delta
		if queue[i].place != place or queue[i].waited > WAITS:
			queue.remove_at(i)
	if now:
		now.note.age += delta
		now.note.punch = maxf(0.0, now.note.punch - delta * 5.0)
		var next_same := queue.size() > 0 and queue[0].subject == now.subject
		if held or now.place != place or queue and (next_same or now.note.age > READ):
			now.note.life = minf(now.note.life, now.note.age + GOES)
		if now.note.age >= now.note.life:
			now = null
	if now == null and not held and queue:
		now = queue.pop_front()
	queue_redraw()


## Where the large words stand right now, or nowhere.
func room() -> Rect2:
	if now == null:
		return Rect2()
	var wide := Style.bold().get_string_size(now.note.text, HORIZONTAL_ALIGNMENT_LEFT, -1, now.note.big).x
	return Rect2(size.x * 0.5 - wide * 0.5, size.y * now.down - now.note.big - 8.0, wide, now.note.big + 38.0)


func clear() -> void:
	queue.clear()
	now = null
	queue_redraw()


func _draw() -> void:
	if now:
		now.note.at = Vector2(size.x * 0.5, size.y * now.down - 10.0 * minf(now.note.age, 1.0))
		Fx.paint_note(self, now.note)
