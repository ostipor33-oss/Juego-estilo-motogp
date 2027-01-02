'use strict';
/* Chapters as scripts. Each segment ends in a checkpoint; the last one holds the boss. */
const LEVELS = {
  1: { speed: 110, segs: [
    function* () {
      yield 1.2; vee('clip', 3, 0.5); yield 2.2; radio('a'); row('clip', 5, 0.3); yield 1.8; row('clip', 5, 0.7); yield clear(6);
      spawn('quill', 0.35); yield 1; radio('b'); spawn('quill', 0.65); yield clear(8); row('clip', 6, 0.5, 56, { amp: 120 }); yield 2; spawn('envelope', 0.4); yield clear(11);
    },
    function* () {
      radio('c'); yield 0.8; vee('clip', 5, 0.3); yield 1.4; vee('clip', 5, 0.7); yield 2; spawn('stamp', 0.5); yield 2.5; spawn('quill', 0.25); spawn('quill', 0.75); yield clear(9);
      spawn('stamp', 0.3); yield 0.9; spawn('stamp', 0.7); row('clip', 6, 0.5); yield clear(9); spawn('envelope', 0.25); spawn('envelope', 0.75); yield 3; row('clip', 5, 0.5, 60, { amp: 90 }); yield clear(12); drop('plate', V.W * 0.8, V.H * 0.5);
    },
    function* () { radio('d'); yield 2.6; setBoss(BOSSES.collector()); yield bossDown(); yield 2.6; },
  ] },
};
