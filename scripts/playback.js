// Compares output.t1 and output.t2 (elapsed-time labels) and fails unless time advanced.
function toSeconds(label) {
  var m = String(label || '').match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (!m) return NaN;
  return m[3] !== undefined
    ? (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3])
    : (+m[1]) * 60 + (+m[2]);
}

var a = toSeconds(output.t1);
var b = toSeconds(output.t2);

if (isNaN(a) || isNaN(b)) {
  throw new Error('Playback check: could not parse elapsed time ("' + output.t1 + '" -> "' + output.t2 + '"). Is this live content without a time label?');
}
if (b <= a) {
  throw new Error('Playback check: elapsed time did not advance (' + output.t1 + ' -> ' + output.t2 + '). Player stalled, paused or failed.');
}
output.playbackAdvancedBy = b - a;
