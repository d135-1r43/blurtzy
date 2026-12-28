-- Dev mode only: two played games for the account "dev", next to its sample quiz. The first has something for most kinds of
-- insight, someone who joined late and answers that never came. The second was stopped early and is close to the 12 months
-- after which Retention.java deletes results. Like the quiz they come back when they were deleted.
insert into game_result (id, owner, quiz_id, title, started_at, total, asked, player_count, right_percent, questions, participants)
values
('a0000000-0000-4000-8000-000000000001', '40744fa8-61fe-4aed-84e3-9c43adf39b60', -1, 'Sample quiz', now() - interval '2 days', 4, 4, 8, 55,
$$[
  {"text": "How many hearts does an octopus have?", "answers": ["One", "Three", "Eight", "None"], "correct": [1], "seconds": 20, "fact": "Two pump blood through the gills, one through the rest of the body."},
  {"text": "Is a tomato a berry, botanically speaking?", "answers": ["Yes", "No"], "correct": [0], "seconds": 10, "fact": null},
  {"text": "What is a group of flamingos called?", "answers": ["A wardrobe", "A carnival", "A flamboyance"], "correct": [2], "seconds": 20, "fact": "Flamingos get their pink from the food they eat."},
  {"text": "Which of these planets have rings?", "answers": ["Saturn", "Venus", "Uranus", "Neptune"], "correct": [0, 2, 3], "seconds": 20, "fact": "Jupiter has them too, but they are faint."}
]$$,
$$[
  {"name": "Mia", "score": 4530, "rank": 1, "answers": [{"choice": 1, "power": 1, "ms": 1500, "right": true, "gain": 1075}, {"choice": 0, "power": 2, "ms": 2400, "right": true, "gain": 1280}, {"choice": 2, "power": 1, "ms": 3300, "right": true, "gain": 985}, {"choice": 0, "power": 2, "ms": 4200, "right": true, "gain": 1190}]},
  {"name": "Dörte", "score": 2625, "rank": 2, "answers": [null, {"choice": 0, "power": 0, "ms": 7600, "right": true, "gain": 520}, {"choice": 2, "power": 1, "ms": 1500, "right": true, "gain": 1075}, {"choice": 0, "power": 1, "ms": 2400, "right": true, "gain": 1030}]},
  {"name": "Lina", "score": 2380, "rank": 3, "answers": [{"choice": 1, "power": 0, "ms": 2300, "right": true, "gain": 785}, {"choice": 1, "power": 1, "ms": 3200, "right": false, "gain": -250}, {"choice": 2, "power": 2, "ms": 4100, "right": true, "gain": 1195}, {"choice": 0, "power": 0, "ms": 5000, "right": true, "gain": 650}]},
  {"name": "Käpt'n Blubb", "score": 2010, "rank": 4, "answers": [{"choice": 0, "power": 0, "ms": 3600, "right": false, "gain": 0}, {"choice": 0, "power": 1, "ms": 4500, "right": true, "gain": 925}, {"choice": 1, "power": 0, "ms": 5400, "right": false, "gain": 0}, {"choice": 2, "power": 2, "ms": 6300, "right": true, "gain": 1085}]},
  {"name": "Tom", "score": 1805, "rank": 5, "answers": [{"choice": 1, "power": 0, "ms": 2800, "right": true, "gain": 760}, {"choice": 1, "power": 2, "ms": 3700, "right": false, "gain": -500}, {"choice": 2, "power": 0, "ms": 4600, "right": true, "gain": 670}, {"choice": 2, "power": 1, "ms": 5500, "right": true, "gain": 875}]},
  {"name": "Oma", "score": 1165, "rank": 6, "answers": [{"choice": 2, "power": 1, "ms": 4100, "right": false, "gain": 0}, {"choice": 1, "power": 1, "ms": 5000, "right": false, "gain": 0}, {"choice": 2, "power": 0, "ms": 5900, "right": true, "gain": 605}, {"choice": 3, "power": 0, "ms": 6800, "right": true, "gain": 560}]},
  {"name": "Cem", "score": 0, "rank": 7, "answers": [{"choice": 2, "power": 2, "ms": 5400, "right": false, "gain": 0}, {"choice": 1, "power": 0, "ms": 6300, "right": false, "gain": 0}, {"choice": 0, "power": 0, "ms": 7200, "right": false, "gain": 0}, {"choice": null, "power": 0, "ms": 20000, "right": false, "gain": 0}]},
  {"name": "Ben", "score": 0, "rank": 7, "answers": [{"choice": 2, "power": 0, "ms": 8000, "right": false, "gain": 0}, {"choice": null, "power": 0, "ms": 10000, "right": false, "gain": 0}, {"choice": null, "power": 0, "ms": 20000, "right": false, "gain": 0}, {"choice": 1, "power": 1, "ms": 3700, "right": false, "gain": 0}]}
]$$),
('a0000000-0000-4000-8000-000000000002', '40744fa8-61fe-4aed-84e3-9c43adf39b60', -1, 'Sample quiz', now() - interval '11 months', 4, 2, 3, 67,
$$[
  {"text": "How many hearts does an octopus have?", "answers": ["One", "Three", "Eight", "None"], "correct": [1], "seconds": 20, "fact": "Two pump blood through the gills, one through the rest of the body."},
  {"text": "Is a tomato a berry, botanically speaking?", "answers": ["Yes", "No"], "correct": [0], "seconds": 10, "fact": null}
]$$,
$$[
  {"name": "Oma", "score": 2095, "rank": 1, "answers": [{"choice": 1, "power": 2, "ms": 4100, "right": true, "gain": 1195}, {"choice": 0, "power": 1, "ms": 5000, "right": true, "gain": 900}]},
  {"name": "Tom", "score": 715, "rank": 2, "answers": [{"choice": 2, "power": 1, "ms": 2800, "right": false, "gain": 0}, {"choice": 0, "power": 0, "ms": 3700, "right": true, "gain": 715}]},
  {"name": "Mia", "score": 575, "rank": 3, "answers": [{"choice": 1, "power": 0, "ms": 1500, "right": true, "gain": 825}, {"choice": 1, "power": 1, "ms": 2400, "right": false, "gain": -250}]}
]$$)
on conflict (id) do nothing;
