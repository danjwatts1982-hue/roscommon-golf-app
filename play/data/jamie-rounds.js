// Recorded locations from Jamie’s 20-round playtest on release 34. All rounds used the same white tees.
const tees = [
  {"x": 0.535437, "y": 0.845},
  {"x": 0.500458, "y": 0.845},
  {"x": 0.5, "y": 0.845},
  {"x": 0.499766, "y": 0.845},
  {"x": 0.5, "y": 0.845},
  {"x": 0.5, "y": 0.845},
  {"x": 0.5, "y": 0.845},
  {"x": 0.498579, "y": 0.845},
  {"x": 0.5, "y": 0.845},
  {"x": 0.494875, "y": 0.845},
  {"x": 0.5, "y": 0.845},
  {"x": 0.5, "y": 0.845},
  {"x": 0.493373, "y": 0.845},
  {"x": 0.500903, "y": 0.845},
  {"x": 0.497509, "y": 0.845},
  {"x": 0.5, "y": 0.845},
  {"x": 0.50491, "y": 0.845},
  {"x": 0.5, "y": 0.845},
];
const firstGreenPin = {"x": 0.464563, "y": 0.115};

// Fixed launch-monitor reference used during this test. Distances are in yards.
const clubs = {
  "Driver": {"label": "Driver", "group": "Woods", "carry": 263, "total": 293},
  "3W": {"label": "3-wood", "group": "Woods", "carry": 224, "total": 232},
  "2i": {"label": "2-iron", "group": "Irons", "carry": 235, "total": 264},
  "4i": {"label": "4-iron", "group": "Irons", "carry": 223, "total": 233},
  "5i": {"label": "5-iron", "group": "Irons", "carry": 199, "total": 207},
  "6i": {"label": "6-iron", "group": "Irons", "carry": 184, "total": 187},
  "7i": {"label": "7-iron", "group": "Irons", "carry": 173, "total": 176},
  "8i": {"label": "8-iron", "group": "Irons", "carry": 156, "total": 159},
  "9i": {"label": "9-iron", "group": "Irons", "carry": 143, "total": 145},
  "PW": {"label": "Pitching wedge", "group": "Wedges", "carry": 126, "total": 129},
  "50°": {"label": "50 degree wedge", "group": "Wedges", "carry": 118, "total": 120},
  "54°": {"label": "54 degree wedge", "group": "Wedges", "carry": 108, "total": 111},
  "58°": {"label": "58 degree wedge", "group": "Wedges", "carry": 95, "total": 96},
  "Putter": {"label": "Putter", "group": "Putters", "carry": null, "total": null},
};

export const jamieStatsClubs = Object.freeze({
  clubReferences: freezeRecord(Object.entries(clubs)
    .map(([name, club]) => ({name, ...club, source: club.carry != null ? 'trackman' : null}))),
  clubTotal(name) { return clubs[name]?.total ?? null; },
  fullShot(name, yards) {
    const club = clubs[name];
    return club?.carry == null || yards >= club.carry * 0.7;
  },
  bagNames(name) { return clubs[name]?.label ?? name; }
});

// A hole stores its putt count, gross and ordered shots. Each landing starts the next shot.
// Every final shot in this recorded series ended at the first-putt position.
const scorecards = [
  {
    date: "2026-07-05T08:00:00.000Z",
    holes: [
      {gross: 3, putts: 1, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.484729, "y": 0.32271}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.460128, "y": 0.12228}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.52433, "y": 0.414457}},
        {"club": "5i", "lie": "rough", "end": {"x": 0.499542, "y": 0.092745}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.35547}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.517518, "y": 0.172925}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.123092}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499977, "y": 0.515707}},
        {"club": "5i", "lie": "rough", "end": {"x": 0.49256, "y": 0.25794}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.500234, "y": 0.10998}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.446576, "y": 0.44048}},
        {"club": "5i", "lie": "rough", "end": {"x": 0.5, "y": 0.132199}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "9i", "lie": "tee", "end": {"x": 0.517761, "y": 0.308104}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.458557, "y": 0.213195}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.13508}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.5, "y": 0.530615}},
        {"club": "6i", "lie": "fairway", "end": {"x": 0.50046, "y": 0.263596}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.5, "y": 0.102141}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.488789, "y": 0.440136}},
        {"club": "9i", "lie": "fairway", "end": {"x": 0.49367, "y": 0.22332}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.50099, "y": 0.114855}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "5i", "lie": "tee", "end": {"x": 0.495944, "y": 0.120945}},
      ]},
      {gross: 3, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499752, "y": 0.497667}},
        {"club": "4i", "lie": "fairway", "end": {"x": 0.505125, "y": 0.131283}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.515298}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.498719, "y": 0.38392}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.482162, "y": 0.187085}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.5, "y": 0.107144}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "9i", "lie": "tee", "end": {"x": 0.464996, "y": 0.214039}},
        {"club": "58°", "lie": "water", "end": {"x": 0.5, "y": 0.086666}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.475565, "y": 0.498589}},
        {"club": "4i", "lie": "fairway", "end": {"x": 0.506627, "y": 0.122231}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.475856, "y": 0.458243}},
        {"club": "9i", "lie": "rough", "end": {"x": 0.493707, "y": 0.223898}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.499097, "y": 0.095251}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.480799, "y": 0.512387}},
        {"club": "5i", "lie": "fairway", "end": {"x": 0.494241, "y": 0.253921}},
        {"club": "54°", "lie": "rough", "end": {"x": 0.502491, "y": 0.131085}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "8i", "lie": "tee", "end": {"x": 0.5, "y": 0.104647}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499025, "y": 0.407517}},
        {"club": "7i", "lie": "rough", "end": {"x": 0.49509, "y": 0.096257}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.468626}, "penalty": 1},
        {"club": "4i", "lie": "rough", "end": {"x": 0.5, "y": 0.111635}},
      ]},
    ]
  },
  {
    date: "2026-07-12T08:00:00.000Z",
    holes: [
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.489199, "y": 0.368746}},
        {"club": "PW", "lie": "rough", "end": {"x": 0.470719, "y": 0.133436}},
      ]},
      {gross: 3, putts: 1, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.500017, "y": 0.493743}},
        {"club": "4i", "lie": "fairway", "end": {"x": 0.499542, "y": 0.104899}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.457016, "y": 0.322861}},
        {"club": "54°", "lie": "rough", "end": {"x": 0.506448, "y": 0.159735}},
        {"club": "58°", "lie": "sand", "end": {"x": 0.5, "y": 0.122497}},
      ]},
      {gross: 7, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499978, "y": 0.514781}},
        {"club": "54°", "lie": "rough", "end": {"x": 0.483235, "y": 0.418602}},
        {"club": "54°", "lie": "rough", "end": {"x": 0.49124, "y": 0.317823}},
        {"club": "PW", "lie": "rough", "end": {"x": 0.504651, "y": 0.156171}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.500234, "y": 0.130241}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.5, "y": 0.443965}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.518213, "y": 0.335389}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.509778, "y": 0.168417}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.110852}},
      ]},
      {gross: 2, putts: 1, shots: [
        {"club": "6i", "lie": "tee", "end": {"x": 0.5, "y": 0.118007}},
      ]},
      {gross: 5, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.521311, "y": 0.516123}},
        {"club": "54°", "lie": "rough", "end": {"x": 0.498243, "y": 0.38617}},
        {"club": "9i", "lie": "fairway", "end": {"x": 0.491631, "y": 0.191429}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.099705}},
      ]},
      {gross: 5, putts: 3, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.488548, "y": 0.50207}},
        {"club": "3W", "lie": "fairway", "end": {"x": 0.500707, "y": 0.098979}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "9i", "lie": "tee", "end": {"x": 0.542657, "y": 0.323548}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.499488, "y": 0.108674}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.523325, "y": 0.487216}, "penalty": 1},
        {"club": "8i", "lie": "rough", "end": {"x": 0.499755, "y": 0.247591}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.505125, "y": 0.110347}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.534765}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.505085, "y": 0.39465}},
        {"club": "8i", "lie": "fairway", "end": {"x": 0.506582, "y": 0.195262}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.129118}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "PW", "lie": "tee", "end": {"x": 0.524815, "y": 0.312928}},
        {"club": "58°", "lie": "water", "end": {"x": 0.5, "y": 0.083795}},
      ]},
      {gross: 6, putts: 3, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.464432, "y": 0.448198}},
        {"club": "9i", "lie": "fairway", "end": {"x": 0.523788, "y": 0.225784}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.506627, "y": 0.12887}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.499876, "y": 0.43008}},
        {"club": "6i", "lie": "fairway", "end": {"x": 0.499097, "y": 0.123897}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.490047, "y": 0.547929}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.497802, "y": 0.39973}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.505305, "y": 0.198297}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.502491, "y": 0.118021}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "9i", "lie": "tee", "end": {"x": 0.5, "y": 0.120687}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499084, "y": 0.411885}},
        {"club": "7i", "lie": "rough", "end": {"x": 0.49509, "y": 0.108155}},
      ]},
      {gross: 5, putts: 3, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.482766}},
        {"club": "4i", "lie": "rough", "end": {"x": 0.5, "y": 0.120501}},
      ]},
    ]
  },
  {
    date: "2026-07-19T08:00:00.000Z",
    holes: [
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.473367, "y": 0.353903}},
        {"club": "PW", "lie": "fairway", "end": {"x": 0.45699, "y": 0.102675}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.524335, "y": 0.418125}},
        {"club": "6i", "lie": "rough", "end": {"x": 0.499542, "y": 0.125642}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.471344, "y": 0.388256}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.52615, "y": 0.192966}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.117842}},
      ]},
      {gross: 4, putts: 1, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.441437, "y": 0.54452}},
        {"club": "4i", "lie": "fairway", "end": {"x": 0.513622, "y": 0.269383}},
        {"club": "PW", "lie": "rough", "end": {"x": 0.500234, "y": 0.112079}},
      ]},
      {gross: 4, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.553424, "y": 0.480533}, "penalty": 1},
        {"club": "4i", "lie": "rough", "end": {"x": 0.5, "y": 0.129326}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "8i", "lie": "tee", "end": {"x": 0.491934, "y": 0.212122}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.136956}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.527132}, "penalty": 1},
        {"club": "6i", "lie": "fairway", "end": {"x": 0.505122, "y": 0.266518}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.5, "y": 0.106621}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.500088, "y": 0.457377}},
        {"club": "4i", "lie": "rough", "end": {"x": 0.500843, "y": 0.10809}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "6i", "lie": "tee", "end": {"x": 0.507159, "y": 0.194118}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.506088, "y": 0.137643}},
      ]},
      {gross: 5, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.534828, "y": 0.502259}},
        {"club": "54°", "lie": "rough", "end": {"x": 0.502531, "y": 0.37152}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.505959, "y": 0.187826}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.505125, "y": 0.127457}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.515668}},
        {"club": "5i", "lie": "fairway", "end": {"x": 0.505593, "y": 0.25978}},
        {"club": "PW", "lie": "fairway", "end": {"x": 0.5, "y": 0.100527}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "50°", "lie": "tee", "end": {"x": 0.539586, "y": 0.345664}},
        {"club": "58°", "lie": "water", "end": {"x": 0.5, "y": 0.148754}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.464351, "y": 0.452627}},
        {"club": "5i", "lie": "fairway", "end": {"x": 0.506627, "y": 0.129652}},
      ]},
      {gross: 4, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499998, "y": 0.479172}},
        {"club": "9i", "lie": "fairway", "end": {"x": 0.478403, "y": 0.240735}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.499097, "y": 0.088071}},
      ]},
      {gross: 7, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499357, "y": 0.57421}, "penalty": 1},
        {"club": "PW", "lie": "rough", "end": {"x": 0.517969, "y": 0.421846}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.491407, "y": 0.212637}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.502491, "y": 0.134443}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "50°", "lie": "tee", "end": {"x": 0.530914, "y": 0.358981}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.087482}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.559917, "y": 0.402655}},
        {"club": "7i", "lie": "fairway", "end": {"x": 0.49509, "y": 0.093325}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.449547, "y": 0.475593}},
        {"club": "8i", "lie": "fairway", "end": {"x": 0.5066, "y": 0.239351}},
        {"club": "54°", "lie": "rough", "end": {"x": 0.5, "y": 0.109256}},
      ]},
    ]
  },
  {
    date: "2026-07-26T08:00:00.000Z",
    holes: [
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.495384, "y": 0.43246}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.47403, "y": 0.216871}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.466726, "y": 0.106462}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499944, "y": 0.435546}},
        {"club": "PW", "lie": "fairway", "end": {"x": 0.493596, "y": 0.221685}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.499542, "y": 0.107663}},
      ]},
      {gross: 4, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.471344, "y": 0.376896}},
        {"club": "54°", "lie": "rough", "end": {"x": 0.491472, "y": 0.192318}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.110907}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.457835, "y": 0.525264}},
        {"club": "5i", "lie": "fairway", "end": {"x": 0.485898, "y": 0.261704}},
        {"club": "PW", "lie": "fairway", "end": {"x": 0.500234, "y": 0.112048}},
      ]},
      {gross: 6, putts: 3, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.553424, "y": 0.470665}},
        {"club": "9i", "lie": "rough", "end": {"x": 0.515098, "y": 0.237808}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.5, "y": 0.107577}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "9i", "lie": "tee", "end": {"x": 0.47307, "y": 0.318963}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.133439}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.531966, "y": 0.467841}},
        {"club": "54°", "lie": "rough", "end": {"x": 0.498603, "y": 0.350504}},
        {"club": "PW", "lie": "fairway", "end": {"x": 0.493883, "y": 0.17102}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.133069}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.499983, "y": 0.484382}},
        {"club": "4i", "lie": "rough", "end": {"x": 0.502275, "y": 0.12364}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "5i", "lie": "tee", "end": {"x": 0.501809, "y": 0.098446}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.534796, "y": 0.50448}, "penalty": 1},
        {"club": "3W", "lie": "rough", "end": {"x": 0.505125, "y": 0.099272}},
      ]},
      {gross: 5, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.560883}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.490955, "y": 0.413584}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.493889, "y": 0.208776}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.5, "y": 0.104115}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "PW", "lie": "tee", "end": {"x": 0.549066, "y": 0.315641}},
        {"club": "58°", "lie": "water", "end": {"x": 0.5, "y": 0.128471}},
      ]},
      {gross: 5, putts: 3, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.446633, "y": 0.433087}},
        {"club": "5i", "lie": "fairway", "end": {"x": 0.506627, "y": 0.102733}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.475815, "y": 0.441947}},
        {"club": "9i", "lie": "rough", "end": {"x": 0.502971, "y": 0.217716}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.499097, "y": 0.103345}},
      ]},
      {gross: 4, putts: 1, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.489944, "y": 0.562914}},
        {"club": "4i", "lie": "fairway", "end": {"x": 0.497316, "y": 0.283881}},
        {"club": "PW", "lie": "rough", "end": {"x": 0.502491, "y": 0.12419}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "50°", "lie": "tee", "end": {"x": 0.559058, "y": 0.307328}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.131742}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.560535, "y": 0.448597}},
        {"club": "7i", "lie": "fairway", "end": {"x": 0.49509, "y": 0.134857}},
      ]},
      {gross: 5, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.449547, "y": 0.503034}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.496366, "y": 0.369187}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.502148, "y": 0.19058}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.112029}},
      ]},
    ]
  },
  {
    date: "2026-08-02T08:00:00.000Z",
    holes: [
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.480377, "y": 0.426108}},
        {"club": "8i", "lie": "fairway", "end": {"x": 0.471639, "y": 0.108289}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.524336, "y": 0.419362}},
        {"club": "6i", "lie": "rough", "end": {"x": 0.499542, "y": 0.110581}},
      ]},
      {gross: 3, putts: 1, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.471344, "y": 0.415786}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.5, "y": 0.106247}},
      ]},
      {gross: 5, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.457845, "y": 0.509576}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.496891, "y": 0.380502}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.507895, "y": 0.184392}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.500234, "y": 0.126391}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.553424, "y": 0.500885}},
        {"club": "4i", "lie": "rough", "end": {"x": 0.5, "y": 0.121301}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "5i", "lie": "tee", "end": {"x": 0.5, "y": 0.078695}, "penalty": 1},
      ]},
      {gross: 5, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.45766}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.50554, "y": 0.340812}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.514427, "y": 0.175258}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.122529}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.488678, "y": 0.468545}},
        {"club": "8i", "lie": "fairway", "end": {"x": 0.480716, "y": 0.231546}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.500049, "y": 0.104146}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "5i", "lie": "tee", "end": {"x": 0.503542, "y": 0.11115}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.523564, "y": 0.470253}},
        {"club": "4i", "lie": "rough", "end": {"x": 0.505125, "y": 0.096284}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.48086, "y": 0.529553}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.503488, "y": 0.391932}},
        {"club": "8i", "lie": "fairway", "end": {"x": 0.496135, "y": 0.192205}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.108927}},
      ]},
      {gross: 2, putts: 1, shots: [
        {"club": "7i", "lie": "tee", "end": {"x": 0.5, "y": 0.105934}},
      ]},
      {gross: 3, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.500448, "y": 0.455326}},
        {"club": "5i", "lie": "rough", "end": {"x": 0.506627, "y": 0.124175}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.475747, "y": 0.414167}},
        {"club": "PW", "lie": "rough", "end": {"x": 0.513458, "y": 0.20632}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.499097, "y": 0.11456}},
      ]},
      {gross: 6, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.490086, "y": 0.542103}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.503983, "y": 0.437434}},
        {"club": "54°", "lie": "rough", "end": {"x": 0.497723, "y": 0.327084}},
        {"club": "PW", "lie": "rough", "end": {"x": 0.494806, "y": 0.162225}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.502491, "y": 0.124029}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "9i", "lie": "tee", "end": {"x": 0.5, "y": 0.17069}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499526, "y": 0.44476}},
        {"club": "6i", "lie": "rough", "end": {"x": 0.49509, "y": 0.095032}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.436261}},
        {"club": "5i", "lie": "rough", "end": {"x": 0.5, "y": 0.117824}},
      ]},
    ]
  },
  {
    date: "2026-08-09T08:00:00.000Z",
    holes: [
      {gross: 5, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.469921, "y": 0.318405}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.446504, "y": 0.157957}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.470527, "y": 0.104789}},
      ]},
      {gross: 4, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499899, "y": 0.399226}},
        {"club": "PW", "lie": "fairway", "end": {"x": 0.477252, "y": 0.203224}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.499542, "y": 0.11859}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.457016, "y": 0.332638}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.5, "y": 0.117284}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.457837, "y": 0.522951}},
        {"club": "4i", "lie": "fairway", "end": {"x": 0.51335, "y": 0.25712}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.500234, "y": 0.130654}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.553424, "y": 0.479016}},
        {"club": "4i", "lie": "rough", "end": {"x": 0.5, "y": 0.116815}},
      ]},
      {gross: 2, putts: 1, shots: [
        {"club": "6i", "lie": "tee", "end": {"x": 0.5, "y": 0.105405}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.521311, "y": 0.507187}},
        {"club": "6i", "lie": "rough", "end": {"x": 0.506416, "y": 0.249129}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.5, "y": 0.100998}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.488534, "y": 0.505543}},
        {"club": "7i", "lie": "fairway", "end": {"x": 0.515087, "y": 0.251637}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.502157, "y": 0.123562}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "5i", "lie": "tee", "end": {"x": 0.499284, "y": 0.103443}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.499604, "y": 0.508191}},
        {"club": "3W", "lie": "fairway", "end": {"x": 0.505125, "y": 0.104534}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.49043, "y": 0.504446}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.511624, "y": 0.375997}},
        {"club": "9i", "lie": "fairway", "end": {"x": 0.517925, "y": 0.187048}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.105584}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "7i", "lie": "tee", "end": {"x": 0.5, "y": 0.102184}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.447149, "y": 0.404657}},
        {"club": "PW", "lie": "fairway", "end": {"x": 0.526476, "y": 0.205707}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.506627, "y": 0.112495}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499887, "y": 0.434194}, "penalty": 1},
        {"club": "5i", "lie": "fairway", "end": {"x": 0.499097, "y": 0.105496}},
      ]},
      {gross: 5, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499473, "y": 0.557212}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.491093, "y": 0.409502}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.514614, "y": 0.200577}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.502491, "y": 0.132276}},
      ]},
      {gross: 4, putts: 1, shots: [
        {"club": "PW", "lie": "tee", "end": {"x": 0.508014, "y": 0.256308}},
        {"club": "58°", "lie": "sand", "end": {"x": 0.529518, "y": 0.191438}},
        {"club": "58°", "lie": "green", "end": {"x": 0.5, "y": 0.17331}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.498858, "y": 0.395136}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.49509, "y": 0.12041}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.434231}},
        {"club": "9i", "lie": "rough", "end": {"x": 0.485431, "y": 0.213182}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.113799}},
      ]},
    ]
  },
  {
    date: "2026-08-16T08:00:00.000Z",
    holes: [
      {gross: 4, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.478929, "y": 0.411193}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.459365, "y": 0.204659}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.464769, "y": 0.095654}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.50001, "y": 0.488218}},
        {"club": "9i", "lie": "fairway", "end": {"x": 0.516829, "y": 0.247143}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.499542, "y": 0.097591}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.415836}},
        {"club": "8i", "lie": "fairway", "end": {"x": 0.5, "y": 0.114987}},
      ]},
      {gross: 6, putts: 3, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.457834, "y": 0.526368}},
        {"club": "5i", "lie": "fairway", "end": {"x": 0.507776, "y": 0.265665}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.500234, "y": 0.122147}},
      ]},
      {gross: 3, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.553424, "y": 0.442386}},
        {"club": "5i", "lie": "rough", "end": {"x": 0.5, "y": 0.106852}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "5i", "lie": "tee", "end": {"x": 0.5, "y": 0.086681}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.5, "y": 0.494312}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.508723, "y": 0.365034}},
        {"club": "PW", "lie": "fairway", "end": {"x": 0.499883, "y": 0.179096}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.114615}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499954, "y": 0.491798}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.513925, "y": 0.243966}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.502236, "y": 0.118133}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "7i", "lie": "tee", "end": {"x": 0.505498, "y": 0.231592}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.501812, "y": 0.130852}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.500179, "y": 0.467287}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.484801, "y": 0.352293}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.522701, "y": 0.175383}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.505125, "y": 0.107725}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.514042}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.495879, "y": 0.378038}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.517942, "y": 0.186524}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.099766}},
      ]},
      {gross: 5, putts: 3, shots: [
        {"club": "8i", "lie": "tee", "end": {"x": 0.5, "y": 0.168882}, "penalty": 1},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.500724, "y": 0.440127}},
        {"club": "5i", "lie": "rough", "end": {"x": 0.506627, "y": 0.11483}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499887, "y": 0.434158}},
        {"club": "6i", "lie": "fairway", "end": {"x": 0.499097, "y": 0.129964}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499453, "y": 0.560089}},
        {"club": "4i", "lie": "rough", "end": {"x": 0.496662, "y": 0.275526}},
        {"club": "PW", "lie": "rough", "end": {"x": 0.502491, "y": 0.113315}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "PW", "lie": "tee", "end": {"x": 0.559168, "y": 0.235005}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.057371}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.560392, "y": 0.437972}},
        {"club": "7i", "lie": "fairway", "end": {"x": 0.49509, "y": 0.120834}},
      ]},
      {gross: 3, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.485954}},
        {"club": "4i", "lie": "rough", "end": {"x": 0.5, "y": 0.126485}},
      ]},
    ]
  },
  {
    date: "2026-08-23T08:00:00.000Z",
    holes: [
      {gross: 6, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.489485, "y": 0.371695}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.482055, "y": 0.282614}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.440285, "y": 0.136152}},
        {"club": "58°", "lie": "green", "end": {"x": 0.457538, "y": 0.125074}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.49998, "y": 0.464261}},
        {"club": "9i", "lie": "fairway", "end": {"x": 0.501365, "y": 0.228401}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.499542, "y": 0.127283}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.471344, "y": 0.410335}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.481211, "y": 0.198404}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.099122}},
      ]},
      {gross: 7, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.457826, "y": 0.53904}, "penalty": 1},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.495518, "y": 0.397901}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.488494, "y": 0.195347}},
        {"club": "58°", "lie": "sand", "end": {"x": 0.500234, "y": 0.125676}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.5, "y": 0.497676}},
        {"club": "8i", "lie": "fairway", "end": {"x": 0.491102, "y": 0.24833}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.5, "y": 0.109319}},
      ]},
      {gross: 3, putts: 1, shots: [
        {"club": "6i", "lie": "tee", "end": {"x": 0.5, "y": 0.13813}, "penalty": 1},
      ]},
      {gross: 4, putts: 1, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.5, "y": 0.522453}},
        {"club": "6i", "lie": "fairway", "end": {"x": 0.518841, "y": 0.25881}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.5, "y": 0.099349}},
      ]},
      {gross: 6, putts: 3, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.488656, "y": 0.474394}},
        {"club": "8i", "lie": "fairway", "end": {"x": 0.49168, "y": 0.236452}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.50241, "y": 0.126665}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "6i", "lie": "tee", "end": {"x": 0.529131, "y": 0.158951}},
        {"club": "58°", "lie": "green", "end": {"x": 0.502111, "y": 0.126544}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.535586, "y": 0.44821}},
        {"club": "4i", "lie": "rough", "end": {"x": 0.505125, "y": 0.094039}},
      ]},
      {gross: 6, putts: 3, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.48086, "y": 0.559681}},
        {"club": "4i", "lie": "rough", "end": {"x": 0.498611, "y": 0.276752}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.5, "y": 0.126749}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "8i", "lie": "tee", "end": {"x": 0.5, "y": 0.154019}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499728, "y": 0.494954}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.525021, "y": 0.242565}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.506627, "y": 0.12065}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499859, "y": 0.422974}},
        {"club": "PW", "lie": "fairway", "end": {"x": 0.505052, "y": 0.206279}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.499097, "y": 0.089057}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.4994, "y": 0.567987}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.506496, "y": 0.419119}},
        {"club": "7i", "lie": "rough", "end": {"x": 0.50683, "y": 0.205473}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.502491, "y": 0.12329}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "8i", "lie": "tee", "end": {"x": 0.5, "y": 0.090688}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.55981, "y": 0.394733}},
        {"club": "9i", "lie": "fairway", "end": {"x": 0.49509, "y": 0.133327}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.449547, "y": 0.524924}},
        {"club": "7i", "lie": "fairway", "end": {"x": 0.50587, "y": 0.261391}},
        {"club": "54°", "lie": "rough", "end": {"x": 0.5, "y": 0.119112}},
      ]},
    ]
  },
  {
    date: "2026-08-30T08:00:00.000Z",
    holes: [
      {gross: 5, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.478314, "y": 0.404861}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.469818, "y": 0.303098}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.483745, "y": 0.148038}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.466282, "y": 0.115236}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.524332, "y": 0.416408}},
        {"club": "6i", "lie": "rough", "end": {"x": 0.499542, "y": 0.103706}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.471344, "y": 0.374613}},
        {"club": "54°", "lie": "rough", "end": {"x": 0.475305, "y": 0.191796}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.115653}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.457811, "y": 0.562331}},
        {"club": "4i", "lie": "fairway", "end": {"x": 0.515886, "y": 0.27711}},
        {"club": "PW", "lie": "rough", "end": {"x": 0.500234, "y": 0.112074}},
      ]},
      {gross: 5, putts: 1, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.464384, "y": 0.428364}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.486492, "y": 0.325013}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.508975, "y": 0.165829}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.11211}},
      ]},
      {gross: 3, putts: 1, shots: [
        {"club": "9i", "lie": "tee", "end": {"x": 0.505418, "y": 0.31496}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.094893}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.5, "y": 0.482567}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.505902, "y": 0.363135}},
        {"club": "PW", "lie": "fairway", "end": {"x": 0.517884, "y": 0.180106}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.121312}},
      ]},
      {gross: 7, putts: 3, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499963, "y": 0.489487}},
        {"club": "54°", "lie": "rough", "end": {"x": 0.512231, "y": 0.362473}},
        {"club": "PW", "lie": "rough", "end": {"x": 0.491093, "y": 0.177103}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.49954, "y": 0.115643}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "4i", "lie": "tee", "end": {"x": 0.505811, "y": 0.079592}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.535729, "y": 0.438065}},
        {"club": "9i", "lie": "rough", "end": {"x": 0.505489, "y": 0.217355}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.505125, "y": 0.105822}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.551432}},
        {"club": "4i", "lie": "fairway", "end": {"x": 0.506769, "y": 0.274516}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.5, "y": 0.127033}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "50°", "lie": "tee", "end": {"x": 0.523469, "y": 0.345259}},
        {"club": "58°", "lie": "water", "end": {"x": 0.5, "y": 0.109279}},
      ]},
      {gross: 5, putts: 3, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.499871, "y": 0.487091}},
        {"club": "4i", "lie": "rough", "end": {"x": 0.506627, "y": 0.125167}},
      ]},
      {gross: 5, putts: 3, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499941, "y": 0.455979}},
        {"club": "5i", "lie": "fairway", "end": {"x": 0.499097, "y": 0.1394}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.490108, "y": 0.538899}},
        {"club": "5i", "lie": "fairway", "end": {"x": 0.493077, "y": 0.272416}},
        {"club": "PW", "lie": "rough", "end": {"x": 0.502491, "y": 0.101925}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "50°", "lie": "tee", "end": {"x": 0.519789, "y": 0.286444}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.126559}},
      ]},
      {gross: 3, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.559315, "y": 0.357865}},
        {"club": "9i", "lie": "fairway", "end": {"x": 0.49509, "y": 0.095245}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.449547, "y": 0.498166}},
        {"club": "3W", "lie": "fairway", "end": {"x": 0.5, "y": 0.109757}},
      ]},
    ]
  },
  {
    date: "2026-09-06T08:00:00.000Z",
    holes: [
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.487481, "y": 0.351059}},
        {"club": "54°", "lie": "rough", "end": {"x": 0.484951, "y": 0.17552}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.46891, "y": 0.096588}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499984, "y": 0.467489}},
        {"club": "9i", "lie": "fairway", "end": {"x": 0.520997, "y": 0.233847}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.499542, "y": 0.092584}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.5, "y": 0.408272}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.49264, "y": 0.314766}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.512615, "y": 0.151392}},
        {"club": "58°", "lie": "sand", "end": {"x": 0.5, "y": 0.131006}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499967, "y": 0.531223}},
        {"club": "4i", "lie": "rough", "end": {"x": 0.502105, "y": 0.263189}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.500234, "y": 0.120458}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.464384, "y": 0.422241}},
        {"club": "6i", "lie": "rough", "end": {"x": 0.5, "y": 0.131538}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "9i", "lie": "tee", "end": {"x": 0.485964, "y": 0.301076}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.109835}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.521311, "y": 0.507247}},
        {"club": "6i", "lie": "rough", "end": {"x": 0.502059, "y": 0.248382}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.5, "y": 0.104561}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.500172, "y": 0.435822}},
        {"club": "4i", "lie": "rough", "end": {"x": 0.499575, "y": 0.111693}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "7i", "lie": "tee", "end": {"x": 0.458033, "y": 0.231771}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.495203, "y": 0.108375}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499681, "y": 0.502692}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.50724, "y": 0.371297}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.497076, "y": 0.186747}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.505125, "y": 0.12337}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.557904}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.494992, "y": 0.40862}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.485139, "y": 0.202281}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.5, "y": 0.127945}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "7i", "lie": "tee", "end": {"x": 0.5, "y": 0.071555}},
      ]},
      {gross: 4, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499676, "y": 0.497862}, "penalty": 1},
        {"club": "4i", "lie": "rough", "end": {"x": 0.506627, "y": 0.123983}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499933, "y": 0.452991}},
        {"club": "4i", "lie": "fairway", "end": {"x": 0.499097, "y": 0.104599}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499398, "y": 0.568229}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.483034, "y": 0.418195}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.508486, "y": 0.208012}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.502491, "y": 0.123538}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "PW", "lie": "tee", "end": {"x": 0.528347, "y": 0.227365}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.063597}},
      ]},
      {gross: 4, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.559945, "y": 0.404732}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.501492, "y": 0.206054}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.49509, "y": 0.10118}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.441692}},
        {"club": "4i", "lie": "rough", "end": {"x": 0.5, "y": 0.110287}},
      ]},
    ]
  },
  {
    date: "2026-09-13T08:00:00.000Z",
    holes: [
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.478507, "y": 0.406843}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.476102, "y": 0.196689}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.459839, "y": 0.117358}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.499933, "y": 0.426303}},
        {"club": "PW", "lie": "fairway", "end": {"x": 0.48408, "y": 0.207484}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.499542, "y": 0.093465}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.471344, "y": 0.349442}},
        {"club": "PW", "lie": "rough", "end": {"x": 0.5, "y": 0.102185}},
      ]},
      {gross: 4, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.457833, "y": 0.52914}},
        {"club": "4i", "lie": "fairway", "end": {"x": 0.495827, "y": 0.262003}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.500234, "y": 0.124208}},
      ]},
      {gross: 5, putts: 3, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.448888}},
        {"club": "5i", "lie": "fairway", "end": {"x": 0.5, "y": 0.135504}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "8i", "lie": "tee", "end": {"x": 0.538386, "y": 0.255809}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.151136}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.472862}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.515248, "y": 0.353081}},
        {"club": "PW", "lie": "fairway", "end": {"x": 0.484391, "y": 0.174183}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.12681}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.500119, "y": 0.449523}},
        {"club": "9i", "lie": "rough", "end": {"x": 0.485849, "y": 0.226238}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.501137, "y": 0.119181}},
      ]},
      {gross: 4, putts: 1, shots: [
        {"club": "6i", "lie": "tee", "end": {"x": 0.516177, "y": 0.17353}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.478748, "y": 0.139211}},
        {"club": "58°", "lie": "green", "end": {"x": 0.499229, "y": 0.114781}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.500478, "y": 0.445977}},
        {"club": "9i", "lie": "fairway", "end": {"x": 0.513362, "y": 0.217266}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.505125, "y": 0.127454}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.550123}},
        {"club": "4i", "lie": "fairway", "end": {"x": 0.492242, "y": 0.271157}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.5, "y": 0.126878}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "PW", "lie": "tee", "end": {"x": 0.519256, "y": 0.296714}},
        {"club": "58°", "lie": "water", "end": {"x": 0.521736, "y": 0.195291}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.5, "y": 0.123207}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.446623, "y": 0.433661}},
        {"club": "9i", "lie": "fairway", "end": {"x": 0.488696, "y": 0.212685}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.506627, "y": 0.107099}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.49986, "y": 0.4235}},
        {"club": "PW", "lie": "fairway", "end": {"x": 0.483382, "y": 0.212373}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.499097, "y": 0.132853}},
      ]},
      {gross: 5, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499416, "y": 0.565567}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.507892, "y": 0.417595}},
        {"club": "7i", "lie": "rough", "end": {"x": 0.498725, "y": 0.203231}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.502491, "y": 0.133539}},
      ]},
      {gross: 3, putts: 1, shots: [
        {"club": "PW", "lie": "tee", "end": {"x": 0.558385, "y": 0.223383}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.08887}},
      ]},
      {gross: 6, putts: 3, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5597, "y": 0.386534}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.505035, "y": 0.19768}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.49509, "y": 0.103549}},
      ]},
      {gross: 3, putts: 1, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.449547, "y": 0.477061}},
        {"club": "4i", "lie": "fairway", "end": {"x": 0.5, "y": 0.120017}},
      ]},
    ]
  },
  {
    date: "2026-09-20T08:00:00.000Z",
    holes: [
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.489771, "y": 0.374641}},
        {"club": "54°", "lie": "rough", "end": {"x": 0.46681, "y": 0.191626}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.472053, "y": 0.093908}},
      ]},
      {gross: 4, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499963, "y": 0.450197}},
        {"club": "9i", "lie": "fairway", "end": {"x": 0.484495, "y": 0.228085}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.499542, "y": 0.113341}},
      ]},
      {gross: 3, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.361345}},
        {"club": "PW", "lie": "fairway", "end": {"x": 0.5, "y": 0.105085}},
      ]},
      {gross: 4, putts: 1, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.499974, "y": 0.520804}},
        {"club": "5i", "lie": "rough", "end": {"x": 0.510925, "y": 0.260305}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.500234, "y": 0.111759}},
      ]},
      {gross: 4, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.481942}},
        {"club": "8i", "lie": "fairway", "end": {"x": 0.489748, "y": 0.236328}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.5, "y": 0.112201}},
      ]},
      {gross: 2, putts: 1, shots: [
        {"club": "6i", "lie": "tee", "end": {"x": 0.5, "y": 0.104288}},
      ]},
      {gross: 7, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.5, "y": 0.478727}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.481713, "y": 0.383813}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.499933, "y": 0.295983}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.491524, "y": 0.146806}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.5, "y": 0.112334}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.499887, "y": 0.509132}},
        {"club": "3W", "lie": "rough", "end": {"x": 0.502425, "y": 0.12028}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "5i", "lie": "tee", "end": {"x": 0.494823, "y": 0.09118}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499561, "y": 0.511299}},
        {"club": "8i", "lie": "fairway", "end": {"x": 0.521258, "y": 0.25576}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.505125, "y": 0.103957}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.5, "y": 0.531837}},
        {"club": "5i", "lie": "fairway", "end": {"x": 0.516961, "y": 0.267656}},
        {"club": "PW", "lie": "fairway", "end": {"x": 0.5, "y": 0.110966}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "8i", "lie": "tee", "end": {"x": 0.5, "y": 0.127665}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.501211, "y": 0.413286}, "penalty": 1},
        {"club": "PW", "lie": "rough", "end": {"x": 0.499667, "y": 0.207544}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.506627, "y": 0.122681}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.475938, "y": 0.491472}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.482894, "y": 0.369175}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.493773, "y": 0.184202}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.499097, "y": 0.099483}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.490166, "y": 0.530449}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.517321, "y": 0.394394}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.491011, "y": 0.192757}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.502491, "y": 0.120778}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "9i", "lie": "tee", "end": {"x": 0.5, "y": 0.146443}, "penalty": 1},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.559249, "y": 0.352964}},
        {"club": "9i", "lie": "fairway", "end": {"x": 0.49509, "y": 0.108499}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.449547, "y": 0.506395}, "penalty": 1},
        {"club": "3W", "lie": "fairway", "end": {"x": 0.5, "y": 0.120103}},
      ]},
    ]
  },
  {
    date: "2026-09-27T08:00:00.000Z",
    holes: [
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.490976, "y": 0.387051}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.467889, "y": 0.188291}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.468799, "y": 0.113422}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.499924, "y": 0.419629}},
        {"club": "6i", "lie": "fairway", "end": {"x": 0.499542, "y": 0.101656}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.351664}},
        {"club": "PW", "lie": "fairway", "end": {"x": 0.5, "y": 0.111339}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.457836, "y": 0.52326}},
        {"club": "5i", "lie": "fairway", "end": {"x": 0.491626, "y": 0.260946}},
        {"club": "PW", "lie": "fairway", "end": {"x": 0.500234, "y": 0.109928}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.446576, "y": 0.445308}},
        {"club": "9i", "lie": "rough", "end": {"x": 0.477787, "y": 0.22679}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.5, "y": 0.134051}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "5i", "lie": "tee", "end": {"x": 0.5, "y": 0.087043}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.472425}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.503423, "y": 0.353538}},
        {"club": "PW", "lie": "fairway", "end": {"x": 0.513223, "y": 0.172574}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.5, "y": 0.129936}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.500092, "y": 0.456365}},
        {"club": "54°", "lie": "rough", "end": {"x": 0.50972, "y": 0.338143}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.513819, "y": 0.167383}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.499623, "y": 0.129945}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "5i", "lie": "tee", "end": {"x": 0.497479, "y": 0.124804}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.534806, "y": 0.503758}},
        {"club": "54°", "lie": "rough", "end": {"x": 0.494085, "y": 0.378308}},
        {"club": "PW", "lie": "fairway", "end": {"x": 0.489486, "y": 0.184539}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.505125, "y": 0.130413}},
      ]},
      {gross: 4, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.542268}},
        {"club": "5i", "lie": "fairway", "end": {"x": 0.501323, "y": 0.273618}},
        {"club": "PW", "lie": "rough", "end": {"x": 0.5, "y": 0.100169}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "PW", "lie": "tee", "end": {"x": 0.532529, "y": 0.26449}},
        {"club": "58°", "lie": "water", "end": {"x": 0.468671, "y": 0.178116}},
        {"club": "58°", "lie": "green", "end": {"x": 0.5, "y": 0.143757}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.500865, "y": 0.432348}},
        {"club": "6i", "lie": "rough", "end": {"x": 0.506627, "y": 0.119779}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.4758, "y": 0.435808}},
        {"club": "PW", "lie": "rough", "end": {"x": 0.496406, "y": 0.220415}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.499097, "y": 0.100652}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.490194, "y": 0.526347}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.514263, "y": 0.392444}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.515954, "y": 0.190825}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.502491, "y": 0.126449}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "9i", "lie": "tee", "end": {"x": 0.5, "y": 0.170416}},
      ]},
      {gross: 7, putts: 3, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.560285, "y": 0.429994}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.52232, "y": 0.322994}},
        {"club": "54°", "lie": "rough", "end": {"x": 0.472387, "y": 0.157358}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.49509, "y": 0.097097}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.5, "y": 0.503476}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.519147, "y": 0.254648}},
        {"club": "54°", "lie": "rough", "end": {"x": 0.5, "y": 0.112674}},
      ]},
    ]
  },
  {
    date: "2026-10-04T08:00:00.000Z",
    holes: [
      {gross: 6, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.471858, "y": 0.338363}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.478118, "y": 0.268054}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.463188, "y": 0.132228}},
        {"club": "58°", "lie": "green", "end": {"x": 0.456744, "y": 0.094326}},
      ]},
      {gross: 7, putts: 3, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.500022, "y": 0.49735}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.519836, "y": 0.366458}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.513495, "y": 0.183093}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.499542, "y": 0.094681}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.471344, "y": 0.371943}},
        {"club": "9i", "lie": "rough", "end": {"x": 0.5, "y": 0.101509}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.441434, "y": 0.548503}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.490828, "y": 0.406975}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.48868, "y": 0.202268}},
        {"club": "58°", "lie": "sand", "end": {"x": 0.500234, "y": 0.111851}},
      ]},
      {gross: 4, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.464384, "y": 0.424406}},
        {"club": "PW", "lie": "rough", "end": {"x": 0.503259, "y": 0.211112}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.131631}},
      ]},
      {gross: 4, putts: 1, shots: [
        {"club": "7i", "lie": "tee", "end": {"x": 0.548648, "y": 0.196719}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.533695, "y": 0.156719}},
        {"club": "58°", "lie": "green", "end": {"x": 0.5, "y": 0.097557}},
      ]},
      {gross: 4, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.458165}},
        {"club": "8i", "lie": "fairway", "end": {"x": 0.482306, "y": 0.229915}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.132505}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.48873, "y": 0.455429}},
        {"club": "4i", "lie": "fairway", "end": {"x": 0.501015, "y": 0.116107}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "5i", "lie": "tee", "end": {"x": 0.494194, "y": 0.103804}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.500728, "y": 0.428165}},
        {"club": "6i", "lie": "fairway", "end": {"x": 0.505125, "y": 0.12341}},
      ]},
      {gross: 5, putts: 1, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.5, "y": 0.522558}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.500407, "y": 0.387814}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.511204, "y": 0.196028}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.103185}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "PW", "lie": "tee", "end": {"x": 0.536458, "y": 0.293411}},
        {"club": "58°", "lie": "water", "end": {"x": 0.5, "y": 0.081619}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.464099, "y": 0.466523}},
        {"club": "9i", "lie": "fairway", "end": {"x": 0.510423, "y": 0.231078}},
        {"club": "54°", "lie": "rough", "end": {"x": 0.506627, "y": 0.09473}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.475797, "y": 0.434565}},
        {"club": "5i", "lie": "rough", "end": {"x": 0.499097, "y": 0.109475}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499431, "y": 0.563303}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.491498, "y": 0.413554}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.509544, "y": 0.203174}},
        {"club": "54°", "lie": "rough", "end": {"x": 0.502491, "y": 0.104995}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "PW", "lie": "tee", "end": {"x": 0.505808, "y": 0.2377}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.06503}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.560115, "y": 0.417344}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.515399, "y": 0.210391}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.49509, "y": 0.103371}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.469149}},
        {"club": "4i", "lie": "rough", "end": {"x": 0.5, "y": 0.114908}},
      ]},
    ]
  },
  {
    date: "2026-10-11T08:00:00.000Z",
    holes: [
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.473506, "y": 0.355338}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.4625, "y": 0.271549}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.488574, "y": 0.13692}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.464463, "y": 0.098087}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.524348, "y": 0.428827}},
        {"club": "PW", "lie": "rough", "end": {"x": 0.513109, "y": 0.213796}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.499542, "y": 0.101342}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.426687}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.505884, "y": 0.21611}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.098902}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.457835, "y": 0.525084}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.508711, "y": 0.38656}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.509475, "y": 0.194446}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.500234, "y": 0.107221}},
      ]},
      {gross: 3, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.553424, "y": 0.507056}},
        {"club": "3W", "lie": "rough", "end": {"x": 0.5, "y": 0.10327}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "6i", "lie": "tee", "end": {"x": 0.5, "y": 0.13888}, "penalty": 1},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.5, "y": 0.468623}},
        {"club": "8i", "lie": "fairway", "end": {"x": 0.512694, "y": 0.23624}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.5, "y": 0.117612}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.488718, "y": 0.458345}},
        {"club": "9i", "lie": "fairway", "end": {"x": 0.486677, "y": 0.232933}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.500516, "y": 0.105818}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "8i", "lie": "tee", "end": {"x": 0.477828, "y": 0.280551}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.504517, "y": 0.106726}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.523326, "y": 0.487159}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.494598, "y": 0.247254}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.505125, "y": 0.119949}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.48086, "y": 0.524886}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.49886, "y": 0.385689}},
        {"club": "9i", "lie": "rough", "end": {"x": 0.49575, "y": 0.195783}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.102782}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "8i", "lie": "tee", "end": {"x": 0.466786, "y": 0.17847}},
        {"club": "58°", "lie": "green", "end": {"x": 0.5, "y": 0.075336}},
      ]},
      {gross: 5, putts: 3, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.464386, "y": 0.450711}},
        {"club": "5i", "lie": "fairway", "end": {"x": 0.506627, "y": 0.12895}},
      ]},
      {gross: 3, putts: 1, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.475728, "y": 0.406494}},
        {"club": "7i", "lie": "rough", "end": {"x": 0.499097, "y": 0.12827}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.490022, "y": 0.55153}},
        {"club": "4i", "lie": "fairway", "end": {"x": 0.515098, "y": 0.274601}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.502491, "y": 0.123486}},
      ]},
      {gross: 3, putts: 1, shots: [
        {"club": "PW", "lie": "tee", "end": {"x": 0.463761, "y": 0.219612}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.05497}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.560363, "y": 0.435817}},
        {"club": "6i", "lie": "fairway", "end": {"x": 0.49509, "y": 0.102274}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.449547, "y": 0.515378}, "penalty": 1},
        {"club": "3W", "lie": "fairway", "end": {"x": 0.5, "y": 0.108816}},
      ]},
    ]
  },
  {
    date: "2026-10-18T08:00:00.000Z",
    holes: [
      {gross: 5, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.479783, "y": 0.419989}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.452139, "y": 0.209255}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.464359, "y": 0.10228}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499982, "y": 0.465602}, "penalty": 1},
        {"club": "5i", "lie": "fairway", "end": {"x": 0.499542, "y": 0.134858}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.417644}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.486597, "y": 0.310732}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.484812, "y": 0.16029}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.111954}},
      ]},
      {gross: 7, putts: 3, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.49997, "y": 0.526135}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.495338, "y": 0.390861}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.512026, "y": 0.192051}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.500234, "y": 0.113959}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.434879}},
        {"club": "5i", "lie": "fairway", "end": {"x": 0.5, "y": 0.09862}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "8i", "lie": "tee", "end": {"x": 0.484651, "y": 0.242973}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.099341}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.5, "y": 0.474326}},
        {"club": "8i", "lie": "fairway", "end": {"x": 0.510002, "y": 0.238064}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.5, "y": 0.110878}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.488496, "y": 0.515391}},
        {"club": "7i", "lie": "fairway", "end": {"x": 0.496112, "y": 0.260647}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.500223, "y": 0.099758}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "9i", "lie": "tee", "end": {"x": 0.504876, "y": 0.354474}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.4985, "y": 0.106708}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.500431, "y": 0.449296}},
        {"club": "4i", "lie": "fairway", "end": {"x": 0.505125, "y": 0.095424}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.496727}},
        {"club": "6i", "lie": "fairway", "end": {"x": 0.516916, "y": 0.2477}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.5, "y": 0.13021}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "PW", "lie": "tee", "end": {"x": 0.522333, "y": 0.25385}},
        {"club": "58°", "lie": "water", "end": {"x": 0.5, "y": 0.10736}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.500035, "y": 0.47807}},
        {"club": "4i", "lie": "rough", "end": {"x": 0.506627, "y": 0.130863}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.475815, "y": 0.441639}},
        {"club": "5i", "lie": "rough", "end": {"x": 0.499097, "y": 0.123744}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.480893, "y": 0.498647}},
        {"club": "5i", "lie": "fairway", "end": {"x": 0.51817, "y": 0.250621}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.502491, "y": 0.112177}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "9i", "lie": "tee", "end": {"x": 0.5, "y": 0.115567}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.560541, "y": 0.449004}},
        {"club": "PW", "lie": "fairway", "end": {"x": 0.513953, "y": 0.22045}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.49509, "y": 0.137093}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.449547, "y": 0.520991}},
        {"club": "6i", "lie": "fairway", "end": {"x": 0.520666, "y": 0.255085}},
        {"club": "54°", "lie": "rough", "end": {"x": 0.5, "y": 0.118736}},
      ]},
    ]
  },
  {
    date: "2026-10-25T08:00:00.000Z",
    holes: [
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.489575, "y": 0.372621}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.494991, "y": 0.183593}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.46218, "y": 0.123207}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.52437, "y": 0.446571}},
        {"club": "9i", "lie": "rough", "end": {"x": 0.522107, "y": 0.223704}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.499542, "y": 0.104319}},
      ]},
      {gross: 5, putts: 3, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.5, "y": 0.384358}},
        {"club": "9i", "lie": "fairway", "end": {"x": 0.5, "y": 0.112065}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.457807, "y": 0.568857}},
        {"club": "4i", "lie": "fairway", "end": {"x": 0.483852, "y": 0.287317}},
        {"club": "9i", "lie": "fairway", "end": {"x": 0.500234, "y": 0.111873}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.423278}},
        {"club": "PW", "lie": "fairway", "end": {"x": 0.492313, "y": 0.211302}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.122879}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "7i", "lie": "tee", "end": {"x": 0.5, "y": 0.156409}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.468607}},
        {"club": "7i", "lie": "fairway", "end": {"x": 0.496507, "y": 0.229048}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.127384}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.488816, "y": 0.433182}},
        {"club": "4i", "lie": "fairway", "end": {"x": 0.49983, "y": 0.103162}},
      ]},
      {gross: 4, putts: 1, shots: [
        {"club": "8i", "lie": "tee", "end": {"x": 0.494976, "y": 0.252202}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.547729, "y": 0.192656}},
        {"club": "58°", "lie": "sand", "end": {"x": 0.499622, "y": 0.108467}},
      ]},
      {gross: 3, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.534739, "y": 0.508585}},
        {"club": "3W", "lie": "rough", "end": {"x": 0.505125, "y": 0.107657}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.5, "y": 0.505267}},
        {"club": "5i", "lie": "fairway", "end": {"x": 0.485398, "y": 0.252039}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.5, "y": 0.121705}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "9i", "lie": "tee", "end": {"x": 0.443802, "y": 0.221484}},
        {"club": "58°", "lie": "water", "end": {"x": 0.5, "y": 0.137928}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.500008, "y": 0.479539}},
        {"club": "4i", "lie": "rough", "end": {"x": 0.506627, "y": 0.110547}},
      ]},
      {gross: 6, putts: 3, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.500051, "y": 0.500812}},
        {"club": "8i", "lie": "fairway", "end": {"x": 0.512088, "y": 0.247649}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.499097, "y": 0.130699}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.490083, "y": 0.542644}},
        {"club": "4i", "lie": "fairway", "end": {"x": 0.496871, "y": 0.269157}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.502491, "y": 0.129396}},
      ]},
      {gross: 2, putts: 1, shots: [
        {"club": "8i", "lie": "tee", "end": {"x": 0.5, "y": 0.092305}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.559656, "y": 0.383235}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.492014, "y": 0.186099}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.49509, "y": 0.119302}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.449547, "y": 0.465328}},
        {"club": "4i", "lie": "fairway", "end": {"x": 0.5, "y": 0.114538}},
      ]},
    ]
  },
  {
    date: "2026-11-01T08:00:00.000Z",
    holes: [
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.472608, "y": 0.346087}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.467643, "y": 0.174532}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.462127, "y": 0.104231}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499935, "y": 0.427849}},
        {"club": "PW", "lie": "fairway", "end": {"x": 0.511756, "y": 0.212122}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.499542, "y": 0.135467}},
      ]},
      {gross: 6, putts: 3, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.399195}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.473374, "y": 0.193283}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.094551}},
      ]},
      {gross: 5, putts: 1, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.457827, "y": 0.538536}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.491681, "y": 0.396802}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.485983, "y": 0.196273}},
        {"club": "58°", "lie": "sand", "end": {"x": 0.500234, "y": 0.111815}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.45019}},
        {"club": "9i", "lie": "fairway", "end": {"x": 0.504014, "y": 0.224291}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.132919}},
      ]},
      {gross: 5, putts: 3, shots: [
        {"club": "8i", "lie": "tee", "end": {"x": 0.527518, "y": 0.265525}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.120693}},
      ]},
      {gross: 7, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.531966, "y": 0.482196}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.481289, "y": 0.391186}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.515723, "y": 0.300215}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.486442, "y": 0.151261}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.5, "y": 0.112867}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499969, "y": 0.488049}},
        {"club": "54°", "lie": "rough", "end": {"x": 0.498551, "y": 0.362128}},
        {"club": "PW", "lie": "rough", "end": {"x": 0.513063, "y": 0.177234}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.50202, "y": 0.115029}},
      ]},
      {gross: 5, putts: 3, shots: [
        {"club": "8i", "lie": "tee", "end": {"x": 0.497834, "y": 0.295217}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.494406, "y": 0.082784}},
      ]},
      {gross: 4, putts: 1, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.534862, "y": 0.499806}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.483708, "y": 0.251232}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.505125, "y": 0.12368}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.48086, "y": 0.554689}},
        {"club": "4i", "lie": "rough", "end": {"x": 0.505903, "y": 0.273028}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.5, "y": 0.129262}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "7i", "lie": "tee", "end": {"x": 0.5, "y": 0.10683}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.500767, "y": 0.437751}, "penalty": 1},
        {"club": "5i", "lie": "rough", "end": {"x": 0.506627, "y": 0.11708}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.475888, "y": 0.471099}},
        {"club": "9i", "lie": "rough", "end": {"x": 0.49538, "y": 0.232568}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.499097, "y": 0.116352}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.48082, "y": 0.509424}},
        {"club": "5i", "lie": "fairway", "end": {"x": 0.494868, "y": 0.257795}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.502491, "y": 0.123975}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "9i", "lie": "tee", "end": {"x": 0.5, "y": 0.162222}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.559414, "y": 0.365251}},
        {"club": "PW", "lie": "fairway", "end": {"x": 0.49509, "y": 0.132104}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.453543}},
        {"club": "4i", "lie": "rough", "end": {"x": 0.5, "y": 0.11835}},
      ]},
    ]
  },
  {
    date: "2026-11-08T08:00:00.000Z",
    holes: [
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.488106, "y": 0.357496}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.471682, "y": 0.131872}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.524381, "y": 0.454699}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.511759, "y": 0.345634}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.498227, "y": 0.167542}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.499542, "y": 0.118031}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.471344, "y": 0.359583}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.494014, "y": 0.280566}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.503016, "y": 0.138947}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.5, "y": 0.110202}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499985, "y": 0.503577}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.507119, "y": 0.370718}},
        {"club": "9i", "lie": "rough", "end": {"x": 0.496765, "y": 0.188772}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.500234, "y": 0.114201}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.553424, "y": 0.504749}},
        {"club": "4i", "lie": "rough", "end": {"x": 0.5, "y": 0.135599}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "7i", "lie": "tee", "end": {"x": 0.51876, "y": 0.188371}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.095869}},
      ]},
      {gross: 7, putts: 3, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.521311, "y": 0.505526}},
        {"club": "54°", "lie": "rough", "end": {"x": 0.510727, "y": 0.376736}},
        {"club": "PW", "lie": "fairway", "end": {"x": 0.485681, "y": 0.184863}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.120864}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.488722, "y": 0.45739}},
        {"club": "4i", "lie": "fairway", "end": {"x": 0.501782, "y": 0.128008}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "5i", "lie": "tee", "end": {"x": 0.503479, "y": 0.138999}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.499602, "y": 0.508338}},
        {"club": "3W", "lie": "fairway", "end": {"x": 0.505125, "y": 0.107295}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.48086, "y": 0.519597}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.505439, "y": 0.384871}},
        {"club": "9i", "lie": "fairway", "end": {"x": 0.489665, "y": 0.193376}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.100269}},
      ]},
      {gross: 2, putts: 1, shots: [
        {"club": "8i", "lie": "tee", "end": {"x": 0.5, "y": 0.146266}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.463837, "y": 0.480962}},
        {"club": "9i", "lie": "fairway", "end": {"x": 0.503367, "y": 0.242977}},
        {"club": "54°", "lie": "rough", "end": {"x": 0.506627, "y": 0.098843}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.475806, "y": 0.43827}},
        {"club": "9i", "lie": "rough", "end": {"x": 0.48643, "y": 0.214352}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.499097, "y": 0.137293}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.49006, "y": 0.546015}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.502702, "y": 0.404549}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.513735, "y": 0.198503}},
        {"club": "58°", "lie": "rough", "end": {"x": 0.502491, "y": 0.105709}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "8i", "lie": "tee", "end": {"x": 0.5, "y": 0.09324}},
      ]},
      {gross: 3, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499339, "y": 0.430897}},
        {"club": "8i", "lie": "rough", "end": {"x": 0.49509, "y": 0.137398}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.449547, "y": 0.51743}},
        {"club": "3W", "lie": "fairway", "end": {"x": 0.5, "y": 0.124748}},
      ]},
    ]
  },
  {
    date: "2026-11-15T08:00:00.000Z",
    holes: [
      {gross: 4, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.477433, "y": 0.395778}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.448191, "y": 0.196294}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.469848, "y": 0.13608}},
      ]},
      {gross: 4, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499979, "y": 0.463467}},
        {"club": "9i", "lie": "fairway", "end": {"x": 0.495897, "y": 0.232338}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.499542, "y": 0.128491}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.354638}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.516247, "y": 0.172721}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.131198}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.441435, "y": 0.546394}},
        {"club": "4i", "lie": "fairway", "end": {"x": 0.500005, "y": 0.272669}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.500234, "y": 0.129118}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.5, "y": 0.477028}},
        {"club": "4i", "lie": "fairway", "end": {"x": 0.5, "y": 0.106062}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "6i", "lie": "tee", "end": {"x": 0.5, "y": 0.105836}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.5, "y": 0.496611}},
        {"club": "7i", "lie": "fairway", "end": {"x": 0.510073, "y": 0.243111}},
        {"club": "54°", "lie": "fairway", "end": {"x": 0.5, "y": 0.130754}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.500202, "y": 0.428156}},
        {"club": "9i", "lie": "rough", "end": {"x": 0.511526, "y": 0.211478}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.502342, "y": 0.121377}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "8i", "lie": "tee", "end": {"x": 0.481018, "y": 0.287684}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.496523, "y": 0.112343}},
      ]},
      {gross: 3, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.534879, "y": 0.498573}},
        {"club": "3W", "lie": "rough", "end": {"x": 0.505125, "y": 0.114747}},
      ]},
      {gross: 6, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.506133}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.503045, "y": 0.379732}},
        {"club": "8i", "lie": "fairway", "end": {"x": 0.513548, "y": 0.183957}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.5, "y": 0.124522}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "8i", "lie": "tee", "end": {"x": 0.5, "y": 0.159332}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.464398, "y": 0.450037}},
        {"club": "9i", "lie": "fairway", "end": {"x": 0.484249, "y": 0.228153}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.506627, "y": 0.128432}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499917, "y": 0.446444}},
        {"club": "5i", "lie": "fairway", "end": {"x": 0.499097, "y": 0.104786}},
      ]},
      {gross: 4, putts: 1, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.499724, "y": 0.520414}},
        {"club": "5i", "lie": "rough", "end": {"x": 0.512307, "y": 0.261503}},
        {"club": "50°", "lie": "rough", "end": {"x": 0.502491, "y": 0.113807}},
      ]},
      {gross: 3, putts: 2, shots: [
        {"club": "9i", "lie": "tee", "end": {"x": 0.5, "y": 0.122312}},
      ]},
      {gross: 5, putts: 2, shots: [
        {"club": "3W", "lie": "tee", "end": {"x": 0.559563, "y": 0.376359}},
        {"club": "50°", "lie": "fairway", "end": {"x": 0.508367, "y": 0.186567}},
        {"club": "58°", "lie": "fairway", "end": {"x": 0.49509, "y": 0.102421}},
      ]},
      {gross: 4, putts: 2, shots: [
        {"club": "Driver", "lie": "tee", "end": {"x": 0.5, "y": 0.522246}},
        {"club": "3W", "lie": "rough", "end": {"x": 0.5, "y": 0.119353}},
      ]},
    ]
  },
];

// First-putt lengths in feet for one, two and three putts. The playtest recorded where the last shot finished, not the putt.
const demoPutts = [[4, 6, 3, 8, 5, 2, 11, 4, 7, 3, 5], [14, 22, 9, 27, 18, 12, 24, 16, 20, 11, 31, 15, 19, 8, 25, 17], [38, 29, 44, 33, 41, 26]];
function makeRound(card, index) {
  const id = 'jamie-' + String(index + 1).padStart(2, '0');
  const holes = {};
  card.holes.forEach((hole, holeIndex) => {
    const number = holeIndex + 1;
    // 45.12.55: a ball in the water costs its penalty stroke here too, and the next shot is played from the drop.
    const wet = shotIndex => hole.shots[shotIndex + 1]?.lie === 'water' && !hole.shots[shotIndex].penalty;
    const drops = hole.shots.filter((shot, i) => wet(i)).length;
    const shots = hole.shots.map((shot, shotIndex) => ({
      id: id + '-' + number + '-' + (shotIndex + 1),
      pos: shotIndex === 0 ? tees[holeIndex] : hole.shots[shotIndex - 1].end,
      end: shot.end,
      lie: shotIndex && wet(shotIndex - 1) ? 'rough' : shot.lie,
      ...(shotIndex && wet(shotIndex - 1) ? {drop: true} : {}),
      club: shot.club,
      clubSource: 'confirmed',
      fix: {src:'placed'},
      penalty: shot.penalty ?? (wet(shotIndex) ? 1 : 0)
    }));
    holes[number] = {
      shots,
      gross: hole.gross + drops,
      putts: hole.putts,
      puttStart: shots.at(-1).end,
      // 45.12.55: the demo saves a first-putt length on every hole, as a golfer who taps it on the putts sheet does.
      ...(hole.putts ? {firstPuttFt: (([a, b, c]) => (hole.putts === 1 ? a : hole.putts === 2 ? b : c))(demoPutts).at((index * 7 + holeIndex * 3) % (hole.putts === 1 ? 11 : hole.putts === 2 ? 16 : 6))} : {}),
      ...(number === 1 ? {greenPin: firstGreenPin} : {})
    };
  });
  return {
    id,
    startedAt: card.date,
    finishedAt: card.date,
    source: 'course',
    explicitClubTags: true,
    startedExplicitly: true,
    playingHandicap: 12,
    state: {hole: 18, startHole: 1, tracking: true, mode: 'distances', holes}
  };
}

function freezeRecord(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freezeRecord);
    Object.freeze(value);
  }
  return value;
}

export const jamieRounds = freezeRecord(scorecards.map(makeRound));
