/* Şematik hareket şekilleri: yalnız veri; çizim app.js içindedir.
   Koordinatlar viewBox "0 -16 200 172" içindir, zemin y=150. Açılar derece cinsinden mutlaktır:
   0 sağ, 90 aşağı, -90 yukarı. anchor sabit temas noktasıdır (ayak, el veya sırt). */
(function () {
  "use strict";

  // Eklem: uzunluk, başlangıç açısı, bitiş açısı, uca bağlı eklemler.
  const j = (length, from, to, ...parts) => ({ length, from, to, parts });
  const head = (from, to = from) => ({ length: 14, from, to, head: true, parts: [] });
  const load = (joint) => ({ ...joint, load: true });
  // Önden görünüşte sol taraf, sağ tarafın aynasıdır.
  const mirror = (joint) => ({
    ...joint,
    from: 180 - joint.from,
    to: 180 - joint.to,
    parts: joint.parts.map(mirror),
  });
  const both = (joint) => [joint, mirror(joint)];
  const pattern = (x, y, joints, props = []) => ({ anchor: [x, y], joints, props });

  const arm = (upperFrom, upperTo, foreFrom, foreTo) =>
    j(22, upperFrom, upperTo, load(j(22, foreFrom, foreTo)));
  // Ön görünüşte sabit duran bacaklar (kalçadan aşağı).
  const frontLegs = both(j(54, 78, 78));
  const seatedLegs = both(j(18, 30, 30, j(28, 85, 85)));

  const patterns = {
    squat: pattern(95, 148, [
      j(32, -90, -60, j(32, -90, -170, j(42, -90, -55, head(-90, -65), arm(70, 40, -40, -40)))),
    ]),
    hinge: pattern(95, 148, [
      j(32, -90, -80, j(32, -90, -115, j(42, -90, -15, head(-90, -20), arm(90, 95, 90, 95)))),
    ]),
    supinePress: pattern(120, 108, [
      j(42, 180, 180, head(180), arm(60, -90, -90, -90)),
      j(32, 5, 5, j(38, 90, 90)),
    ], [[60, 116, 135, 116], [70, 116, 70, 148], [125, 116, 125, 148]]),
    floorPress: pattern(110, 142, [
      j(42, 180, 180, head(180), arm(0, -90, -90, -90)),
      j(32, -45, -45, j(32, 80, 80)),
    ]),
    inclinePress: pattern(120, 118, [
      j(42, 215, 215, head(215), arm(80, -75, -85, -80)),
      j(32, 5, 5, j(32, 90, 90)),
    ], [[122, 128, 76, 96], [122, 128, 142, 128], [122, 128, 122, 148]]),
    seatedPress: pattern(80, 110, [
      j(42, -95, -95, head(-90), arm(130, 5, 0, 0)),
      j(32, 0, 0, j(38, 90, 90)),
    ], [[66, 118, 106, 118], [68, 60, 72, 118], [86, 118, 86, 148]]),
    pushUp: pattern(40, 148, [
      j(64, -24, -10, j(42, -24, -10, head(-24, -10), arm(90, 160, 90, 30))),
    ]),
    fly: pattern(100, 96, [
      ...frontLegs,
      j(40, -90, -90, head(-90), ...both(arm(0, 110, -15, 70))),
    ]),
    pulldown: pattern(100, 112, [
      ...seatedLegs,
      j(42, -90, -90, head(-90), ...both(arm(-60, 60, -80, -80))),
    ], [[74, 120, 126, 120]]),
    // Eller barda sabittir: zincir elden kalçaya doğru iner.
    pullUp: pattern(100, 16, [
      j(22, 90, 20, j(22, 90, 160, head(-60), j(42, 90, 100, j(32, 90, 80, j(30, 160, 160))))),
    ], [[70, 16, 130, 16]]),
    seatedRow: pattern(70, 116, [
      j(42, -90, -95, head(-90), arm(30, 120, 10, 0)),
      j(32, -5, -5, j(32, 30, 30)),
    ], [[55, 124, 92, 124], [136, 116, 128, 146]]),
    bentRow: pattern(85, 148, [
      j(32, -85, -85, j(32, -110, -110, j(42, -15, -15, head(-15), arm(90, 160, 90, 90)))),
    ]),
    legPress: pattern(70, 120, [
      j(42, 215, 215, head(215), arm(70, 70, 20, 20)),
      j(32, -80, -40, load(j(32, 15, -35))),
    ], [[34, 102, 72, 130], [58, 130, 88, 130]]),
    lunge: pattern(118, 148, [
      j(32, -90, -90, j(32, -105, -180,
        j(42, -90, -90, head(-90), arm(90, 90, 90, 90)),
        j(32, 105, 90, j(32, 105, 180)))),
    ]),
    overheadPress: pattern(100, 148, [
      j(32, -90, -90, j(32, -90, -90, j(42, -90, -90, head(-90, -100), arm(60, -85, -85, -90)))),
    ]),
    lateralRaise: pattern(100, 96, [
      ...frontLegs,
      j(40, -90, -90, head(-90), ...both(arm(83, 0, 86, -5))),
    ]),
    rearFly: pattern(100, 96, [
      ...frontLegs,
      j(24, -90, -90, head(-90), ...both(arm(95, 0, 88, -10))),
    ]),
    facePull: pattern(90, 148, [
      j(32, -90, -90, j(32, -90, -90, j(36, -90, -90, head(-90), arm(0, -160, 0, -15)))),
    ], [[170, 24, 170, 148]]),
    curl: pattern(100, 148, [
      j(32, -90, -90, j(32, -90, -90, j(42, -90, -90, head(-90), arm(90, 85, 85, -60)))),
    ]),
    pushdown: pattern(95, 148, [
      j(32, -90, -90, j(32, -90, -90, j(42, -90, -90, head(-90), arm(95, 95, -25, 85)))),
    ], [[135, 0, 135, 148]]),
    // Eller sehpada sabittir.
    dip: pattern(70, 104, [
      j(22, -90, -140, j(22, -90, -10, head(-80), j(42, 85, 85, j(32, 15, -15, j(32, 70, 65))))),
    ], [[44, 108, 78, 108], [50, 108, 50, 148]]),
    plank: pattern(40, 148, [
      j(64, -12, -14, j(42, -12, -14, head(-8), j(22, 90, 90, j(22, 0, 0)))),
    ]),
    crunch: pattern(105, 143, [
      j(42, 180, 215, head(180, 232), arm(20, 45, -110, -75)),
      j(32, -55, -55, j(32, 65, 65)),
    ]),
    hangingRaise: pattern(100, 0, [
      j(22, 90, 90, j(22, 90, 90, head(-60), j(42, 90, 90, j(32, 90, -5, j(32, 90, 105))))),
    ], [[70, 0, 130, 0]]),
    kneelingCrunch: pattern(100, 146, [
      j(32, 180, 180),
      j(32, -90, -100, j(42, -85, 0, head(-75, 40), arm(-30, 60, -130, -40))),
    ], [[164, -10, 164, 148]]),
    bridge: pattern(58, 144, [
      head(180),
      j(22, 5, 5, j(22, 5, 5)),
      j(42, 0, -25, j(32, -50, -10, j(32, 75, 87))),
    ]),
    legCurl: pattern(70, 100, [
      j(42, -95, -95, head(-90), arm(80, 80, 30, 30)),
      j(32, 0, 0, load(j(32, 10, 110))),
    ], [[54, 108, 96, 108], [76, 108, 76, 148], [58, 54, 63, 108]]),
    deadBug: pattern(110, 138, [
      j(42, 180, 180, head(180), arm(-90, -180, -90, -180), arm(-90, -90, -90, -90)),
      j(32, -90, -12, j(32, 0, -12)),
      j(32, -90, -90, j(32, 0, 0)),
    ]),
  };

  const byExercise = {
    "bench-press": "supinePress",
    "incline-dumbbell-press": "inclinePress",
    "push-up": "pushUp",
    "cable-fly": "fly",
    "floor-press": "floorPress",
    "chest-press": "seatedPress",
    deadlift: "hinge",
    "lat-pulldown": "pulldown",
    "pull-up": "pullUp",
    "seated-row": "seatedRow",
    "dumbbell-row": "bentRow",
    "machine-row": "seatedRow",
    squat: "squat",
    "goblet-squat": "squat",
    "body-squat": "squat",
    "leg-press": "legPress",
    "romanian-deadlift": "hinge",
    "db-rdl": "hinge",
    "walking-lunge": "lunge",
    "reverse-lunge": "lunge",
    "glute-bridge": "bridge",
    "seated-leg-curl": "legCurl",
    "overhead-press": "overheadPress",
    "machine-shoulder": "overheadPress",
    "lateral-raise": "lateralRaise",
    "rear-delt-fly": "rearFly",
    "face-pull": "facePull",
    "barbell-curl": "curl",
    "hammer-curl": "curl",
    "dumbbell-curl": "curl",
    "triceps-pushdown": "pushdown",
    "bench-dip": "dip",
    plank: "plank",
    crunch: "crunch",
    "hanging-knee-raise": "hangingRaise",
    "cable-crunch": "kneelingCrunch",
    "dead-bug": "deadBug",
  };

  globalThis.ToreFigures = { patterns, byExercise };
})();
