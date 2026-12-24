extends RefCounted
## Keep the active run and the result in one record. A finished run is
## consumed here, before its ending is shown. Classic saves stay read-only.
const Book := preload("book.gd")
const Climb := preload("climb.gd")
const PATH := "user://borrowed-dawn-v1.save"
var record := {"version": 1, "legacy": 0, "wins": 0, "run": {}, "sound": true, "fast": false}
var writable := true


func restore() -> void:
	if FileAccess.file_exists(PATH):
		var file := FileAccess.open(PATH, FileAccess.READ)
		var data: Variant = file.get_var(false) if file else null
		if not data is Dictionary or data.get("version") != 1:
			writable = false
			return
		record = data
	if OS.has_feature("web"):
		var classic: Variant = JavaScriptBridge.eval("Number(window.frameElement?.dataset.clears || 0)", true)
		if classic != null:
			record.legacy = maxi(record.legacy, int(classic))


func clears() -> int:
	return record.legacy + record.wins


func unlocked() -> int:
	return mini(3, 1 + clears())


func finish() -> void:
	var r: Dictionary = record.run
	if r.is_empty() or r.screen not in ["won", "lost"]:
		return
	if r.screen == "won" and r.hp > 0 and r.floor == Climb.LAST and r.wardens == Book.WARDENS:
		record.wins += 1
	record.run = {}


func save() -> void:
	if not writable:
		return
	var file := FileAccess.open(PATH + ".tmp", FileAccess.WRITE)
	if not file:
		writable = false
		return
	file.store_var(record, false)
	file.flush()
	var ok := file.get_error() == OK
	file.close()
	writable = ok and DirAccess.rename_absolute(PATH + ".tmp", PATH) == OK
