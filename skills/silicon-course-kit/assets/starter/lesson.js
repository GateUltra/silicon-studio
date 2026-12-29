'use strict'
// This calibration fixture tests the player before real artwork and rules exist.
// Replace with a topic-specific drawing, measurements, grips and feedback.
const Director = {
 measure(spec, v) {
  return Object.entries(spec.target).map(([key,goal])=>[key,v[key]+' / '+goal,v[key]===goal])
 },
 draw(frame, ink) {
  return ink.generic(frame)
 }
}
