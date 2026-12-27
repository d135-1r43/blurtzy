-- Dev mode only: gives the account "dev" from keycloak/dev-users.json a quiz to play with. Flyway runs this after
-- every start, so the quiz comes back when it was deleted, while edits to it survive. The questions cover two, three
-- and four answers, several right ones, a missing fact, and texts near the length limits.
-- Real ids are positive, so -1 is never taken.
insert into quiz (id, owner, version, title, questions, updated_at)
values (-1, '40744fa8-61fe-4aed-84e3-9c43adf39b60', 0, 'Sample quiz', $$[
  {"text": "How many hearts does an octopus have?", "answers": ["One", "Three", "Eight", "None"], "correct": [1], "seconds": 20, "fact": "Two pump blood through the gills, one through the rest of the body."},
  {"text": "Is a tomato a berry, botanically speaking?", "answers": ["Yes", "No"], "correct": [0], "seconds": 10, "fact": null},
  {"text": "Which of these planets have rings?", "answers": ["Saturn", "Venus", "Uranus", "Neptune"], "correct": [0, 2, 3], "seconds": 20, "fact": "Jupiter has them too, but they are faint."},
  {"text": "What is a group of flamingos called?", "answers": ["A wardrobe", "A carnival", "A flamboyance"], "correct": [2], "seconds": 20, "fact": "Flamingos get their pink from the food they eat."},
  {"text": "Which of these was built first, if you line them up from oldest to newest and do not let the loudest person in the room talk you out of the right answer?", "answers": ["The Colosseum in Rome, with seats for tens of thousands of noisy spectators", "The Taj Mahal in Agra, a tomb of white marble that took about twenty years", "The Eiffel Tower in Paris, which was only meant to stand for twenty years", "The Great Pyramid of Giza, already ancient on the day Cleopatra was born"], "correct": [3], "seconds": 30, "fact": "Cleopatra lived closer in time to the first Moon landing than to the building of the Great Pyramid. It went up around 2560 BC, and she was born some 2,500 years later, in 69 BC."}
]$$, now())
on conflict (id) do nothing;
