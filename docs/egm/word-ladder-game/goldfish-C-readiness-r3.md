NOT-READY

1. The three catalog entries have required `title` fields, but §4 `src/data/puzzles.json` gives no titles. What titles should the picker display?
2. The catalog boundary is asynchronous, but §2 and §4 `src/components/PuzzlePicker.tsx` and `src/App.tsx` specify no loading state. What should players see while the catalog is loading?
3. The catalog boundary can fail, but §2 and §4 `src/App.tsx` specify no failure behavior. What should players see if loading the catalog fails?
